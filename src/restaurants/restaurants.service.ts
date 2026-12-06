import { ForbiddenException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from '../db/schema/index.js'
import { CreateRestaurantDto } from "./dto/create-restaurant.dto.js";
import { and, count, eq, ilike, or, sql } from "drizzle-orm";
import { UpdateRestaurantDto } from "./dto/update-restaurant.dto.js";

@Injectable()
export class RestaurantService {

    private readonly logger = new Logger(RestaurantService.name)

    constructor(
        @Inject('DB') private db: NeonHttpDatabase<typeof schema>,
        @Inject(CACHE_MANAGER) private cache: Cache,
    ) { }

    async create(ownerId: string, dto: CreateRestaurantDto) {
        const [existing] = await this.db
            .select()
            .from(schema.restaurants)
            .where(eq(schema.restaurants.ownerId, ownerId))

        if (existing) throw new ForbiddenException("You already have a restaurant")

        const [restaurant] = await this.db
            .insert(schema.restaurants)
            .values({
                ownerId: ownerId,
                name: dto.name,
                description: dto.description,
                address: dto.address,
                cuisineType: dto.cuisineType,
                imageUrl: dto.imageUrl
            }).returning()

        await this.clearRestaurantLists()

        return restaurant
    }

    async findMineRestaurant(ownerId: string) {
        const [restaurant] = await this.db
            .select()
            .from(schema.restaurants)
            .where(eq(schema.restaurants.ownerId, ownerId))
        if (!restaurant) throw new NotFoundException("You have no restaurant!")

        return restaurant
    }

    async findRestaurantById(id: string) {
        const cacheKey = `restaurant:${id}`
        const cached = await this.cache.get<schema.Restaurant>(cacheKey)
        if (cached) return cached

        const [restaurant] = await this.db
            .select()
            .from(schema.restaurants)
            .where(eq(schema.restaurants.id, id))

        if (!restaurant) throw new NotFoundException("This restaurant does not exists!")

        await this.cache.set(cacheKey, restaurant, 60_000)

        return restaurant
    }

    async findAll(search?: string, page = 1, limit = 10) {
        const cacheKey = `restaurants:list:${search ?? ''}:${page}:${limit}`
        const useCache = !search && page === 1 && limit === 10
        const cached = useCache ? await this.cache.get<{
            data: schema.Restaurant[]; page: number; limit: number; total: number;
        }>(cacheKey) : undefined
        if (cached) return cached
        const offset = (page - 1) * limit

    const escapedSearch = search
        ? search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        : undefined;

    const whereClause = escapedSearch
        ? or(
            sql`${schema.restaurants.name} ~* ${escapedSearch}`,
            sql`COALESCE(${schema.restaurants.description}, '') ~* ${escapedSearch}`,
            sql`${schema.restaurants.cuisineType} ~* ${escapedSearch}`
        )
        : undefined;

        // const whereClause = search
        //     ? (
        //         and(
        //             eq(schema.restaurants.isOpen, true),
        //             or(
        //                 ilike(schema.restaurants.name, `%${search}%`),
        //                 ilike(schema.restaurants.cuisineType, `%${search}%`)
        //             )
        //         )
        //     ) : undefined

        const [data, [{ total }]] = await Promise.all([
            this.db
                .select()
                .from(schema.restaurants)
                .where(whereClause)
                .limit(limit)
                .offset(offset),
            this.db
                .select({ total: count() })
                .from(schema.restaurants)
                .where(whereClause),
        ]);

        const result = {
            data, page, limit, total: Number(total)
        }
        if (useCache) await this.cache.set(cacheKey, result, 60_000)
        return result

    }

    async updateRestaurant(id: string, ownerId: string, dto: UpdateRestaurantDto) {
        const [restaurant] = await this.db
            .select()
            .from(schema.restaurants)
            .where(eq(schema.restaurants.id, id))

        if (!restaurant) throw new NotFoundException("Restaurant does not exists!")

        if (restaurant.ownerId !== ownerId) throw new ForbiddenException("You do not own this restaurant!")

        const [updated] = await this.db
            .update(schema.restaurants)
            .set({
                ...dto,
                updatedAt: new Date()
            })
            .where(eq(schema.restaurants.id, id))
            .returning()

        await this.cache.del(`restaurant:${id}`)
        await this.clearRestaurantLists()

        return updated
    }

    private async clearRestaurantLists() {
        await this.cache.del('restaurants:list::1:10')
    }

}
