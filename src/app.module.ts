import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { DbModule } from './db/db.module.js';
import { AuthModule } from './auth/auth.Module.js';
import { RestaurantModule } from './restaurants/restaurants.module.js';
import { MenuModule } from './menu/menu.module.js';
import { OrderModule } from './orders/orders.module.js';
import { DriversModule } from './drivers/drivers.module.js';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal:true}),
    CacheModule.register({
      isGlobal: true,
      stores: [createKeyv(process.env.REDIS_URL ?? 'redis://localhost:6379')],
      ttl: 60_000,
    }),
    DbModule,
    AuthModule,
    RestaurantModule,
    MenuModule,
    OrderModule,
    DriversModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
