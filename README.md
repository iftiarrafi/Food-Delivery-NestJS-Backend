# Food Delivery API

A role-based food delivery backend built with NestJS, TypeScript, PostgreSQL, and Drizzle ORM. It supports restaurant discovery and menus, customer ordering, live order updates over WebSockets, driver availability and delivery assignment, and a recorded **60 BDT earning per delivery** for later payout tracking.

> Payment processing is not implemented. The project assumes the customer's order payment has already been completed.

## Features

- JWT authentication and role-based access for customers, restaurant owners, and drivers.
- Restaurant profiles, menu categories, and menu items.
- Server-side order validation and total calculation.
- Order lifecycle: `CONFIRMED → COOKING → READY_FOR_DELIVERY → DELIVERY_MAN_COMING → PICKED_UP → DELIVERED`; restaurant owners can cancel while an order is `CONFIRMED`.
- Socket.IO order updates for customers, restaurant owners, and active drivers.
- Driver availability toggle and ready-order feed.
- Delivery history with assignment, pickup, and delivery timestamps.
- Pending driver payout record of **60.00 BDT per claimed delivery**.
- PostgreSQL schema and versioned SQL migrations managed with Drizzle.

## Tech stack

- NestJS 12, TypeScript, Node.js (ESM)
- PostgreSQL on Neon Serverless
- Drizzle ORM and Drizzle Kit
- JWT, Socket.IO, class-validator
- Vitest

## Requirements

- Node.js compatible with this project's dependencies
- PostgreSQL database (Neon or another compatible PostgreSQL connection)

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   DATABASE_URL=postgresql://user:password@host/database?sslmode=require
   JWT_SECRET=replace-with-a-long-random-secret
REDIS_URL=redis://localhost:6379
   PORT=3000
   ```

   Keep `.env` private and never commit credentials.

3. Start Redis locally with Docker Compose:

   ```bash
   docker compose up -d redis
   ```

4. Apply the SQL migrations in the `drizzle/` directory to your database in order, including the delivery and payout migrations. The app expects the schema to exist before it starts.

5. Start the development server:

   ```bash
   npm run start:dev
   ```

The REST API is prefixed with `/api`, for example `http://localhost:3000/api`.

## Main API routes

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register an account (role is supplied by registration DTO) |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/auth/me` | Authenticated | Get the current user from the JWT |
| GET / POST | `/api/restaurants` | Public read / owner create | List or create a restaurant |
| GET | `/api/restaurants/:id` | Public | Get restaurant details |
| GET / POST | `/api/menu/items/:restaurantId` / `/api/menu/items` | Authenticated read / owner create | Read or add menu items |
| POST | `/api/orders` | Customer | Place an order |
| GET | `/api/orders/restaurant/mine` | Restaurant owner | List orders for the owner's restaurant |
| GET | `/api/orders/ready-for-delivery` | Driver | List orders available to claim |
| PATCH | `/api/orders/:id/status` | Restaurant owner or driver | Advance an allowed order status |
| PATCH | `/api/drivers/availability` | Driver | Set driver availability with `{ "isActive": true }` or `false` |
| GET | `/api/drivers/deliveries` | Driver | View delivery and payout history |

Authenticated REST calls use `Authorization: Bearer <JWT>`. Exact request fields are defined by the DTOs in `src/`.

## Real-time order updates

Connect a Socket.IO client to the `/orders` namespace and provide its JWT in the handshake:

```js
const socket = io('http://localhost:3000/orders', {
  auth: { token: jwt },
});

socket.on('order:update', (order) => console.log('Order changed', order));
socket.on('order:ready', (order) => console.log('Ready for delivery', order));
socket.on('orders:ready', (orders) => console.log('Current ready orders', orders));
```

Drivers need to be active to receive ready-order broadcasts. When they activate, the server sends the current ready-order list as `orders:ready`; each newly ready order is broadcast as `order:ready`. Order status changes are sent as `order:update` to the customer and relevant restaurant and driver rooms.

## Delivery earnings

When a driver claims a ready order, the backend creates a delivery record with the driver, assignment time, payout amount (**60.00**), currency (**BDT**), and payout status (**PENDING**). Pickup and delivery times are recorded as the driver advances the order. Payment execution and payout administration are not implemented yet.

## Development commands

```bash
npm run start:dev  # Start with watch mode
npm run build      # Compile the application
npm run lint       # Run Oxlint
npm test           # Run unit tests
npm run test:e2e   # Run end-to-end tests
```

## Project structure

```
src/
  auth/        Registration, login, JWT guards, and role checks
  db/          Drizzle connection and PostgreSQL schema
  drivers/     Driver availability and delivery history
  menu/        Restaurant categories and menu items
  orders/      Order lifecycle, service, controller, and WebSocket gateway
  restaurants/ Restaurant profiles and ownership
drizzle/      SQL migrations
```

## Observability

The app includes NestJS Observe integration. To connect an Observe project, run `npx @nestjs/observe link` and follow its prompts. The generated credentials belong in your local environment and should not be committed.

## License

This project currently declares `UNLICENSED` in `package.json`.
