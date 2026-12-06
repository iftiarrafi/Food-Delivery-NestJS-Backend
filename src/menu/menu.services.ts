import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from '../db/schema/index.js'
import { CreateCategoryDto } from "./dto/create-category.dto.js";
import { eq } from "drizzle-orm";
import { CreateMenuItemDto } from "./dto/create-menu-item.dto.js";
import { UpdateMenuItemDto } from "./dto/update-menu-item.dto.js";
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

@Injectable()
export class MenuService {
    constructor(
        @Inject('DB') private db: NeonHttpDatabase<typeof schema>,
        @Inject(CACHE_MANAGER) private cache: Cache,
    ) { }
    async getRestaurantByOwnerId(ownerId: string) {
        const [restaurant] = await this.db.select().from(schema.restaurants).where(eq(schema.restaurants.ownerId, ownerId))
        return restaurant
    }
    // ------------------------------- Category section ------------------------------- //

    // creating new category
    async createCategories(ownerId: string, dto: CreateCategoryDto) {
        const restaurant = await this.getRestaurantByOwnerId(ownerId)
        if (!restaurant) throw new NotFoundException('Create a restaurant first')

        const [category] = await this.db
            .insert(schema.menuCategories)
            .values({ restaurantId: restaurant.id, name: dto.name })
            .returning()
        await this.cache.del(`menu:categories:${restaurant.id}`)
        return category
    }

    // get all categories of a restaurant
    async getCategoriesByRestaurantId(restaurantId: string) {

        const cacheKey = `menu:categories:${restaurantId}`
        const cached = await this.cache.get<schema.MenuCategory[]>(cacheKey)

        if (cached) return cached
        const restaurant = await this.db.select().from(schema.restaurants).where(eq(schema.restaurants.id, restaurantId))
        if (!restaurant) throw new NotFoundException('No restaurants found')

        const categories = await this.db.select().from(schema.menuCategories)
            .where(eq(schema.menuCategories.restaurantId, restaurantId))

        await this.cache.set(cacheKey, categories, 60_000)
        return categories
    }

    // update category

    // delete category

    // ------------------------------- Item section ------------------------------- //

    async createItem(ownerId: string, dto: CreateMenuItemDto) {
        const restaurant = await this.getRestaurantByOwnerId(ownerId);

        if (!restaurant) throw new NotFoundException('Create a restaurant first');

        const my_categories = await this.db.select().from(schema.menuCategories).where(eq(schema.menuCategories.restaurantId , restaurant.id))
        
        const isValidCategory = my_categories.some(
        (category) => category.id === dto.categoryId,
        );

        if (!isValidCategory) {
        throw new BadRequestException("Category does not belong to this restaurant");
        }

        const [item] = await this.db
            .insert(schema.menuItems)
            .values({
                restaurantId: restaurant.id,
                categoryId: dto.categoryId,
                name: dto.name,
                description: dto.description,
                price: dto.price,
                imageUrl: dto.imageUrl,
            })
            .returning();

        await this.cache.del(`menu:items:${restaurant.id}`)

        return item;
    }

    async getItemsByRestaurantId(restaurantId :string){

        const cacheKey = `menu:items:${restaurantId}`
        const cached = await this.cache.get<schema.MenuItem[]>(cacheKey)

        if (cached) return cached

        const restaurant = await this.db.select().from(schema.restaurants).where(eq(schema.restaurants.id, restaurantId))
        if (!restaurant) throw new NotFoundException('No restaurants found')

        const item = await this.db.select().from(schema.menuItems).where(eq(schema.menuItems.restaurantId , restaurantId))
        await this.cache.set(cacheKey, item, 60_000)
        
        return item
    }

    // update item
    async updateItem(id:string , ownerId:string , dto:UpdateMenuItemDto){
        const [item] = await this.db.select().from(schema.menuItems).where(eq(schema.menuItems.id , id))
        if(!item) throw new NotFoundException("No Item found!")

        const restaurant = await this.getRestaurantByOwnerId(ownerId);
        if (!restaurant) throw new NotFoundException('Create a restaurant first');

        if(item.restaurantId !== restaurant.id){
            throw new ForbiddenException('This item does not belong to your restaurant')
        }

        const my_categories = await this.db.select().from(schema.menuCategories).where(eq(schema.menuCategories.restaurantId , restaurant.id))
        
        const isValidCategory = my_categories.some(
        (category) => category.id === dto.categoryId,
        );

        if (!isValidCategory) {
        throw new BadRequestException("Category does not belong to this restaurant");
        }

        const [update] = await this.db.update(schema.menuItems)
        .set({...dto,updatedAt: new Date()}).where(eq(schema.menuItems.id, id)).returning()

        await this.cache.del(`menu:items:${restaurant.id}`)

        return update
    }

    //delete item

    async deleteItem(id:string , ownerId:string){
        const restaurant = await this.getRestaurantByOwnerId(ownerId)
        if (!restaurant) throw new NotFoundException('Create a restaurant first');

        const [item] = await this.db.select().from(schema.menuItems).where(eq(schema.menuItems.id , id))
        if(!item) throw new NotFoundException("No Item found!")

        if(item.restaurantId !== restaurant.id){
            throw new ForbiddenException('This item does not belong to your restaurant')
        }

        await this.db.delete(schema.menuItems).where(eq(schema.menuItems.id , id))

        await this.cache.del(`menu:items:${restaurant.id}`)

        return {message: "item deleted"}

    }
}
