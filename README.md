# Food Delivery API

A role-based food delivery backend built with NestJS, TypeScript, PostgreSQL, Drizzle ORM, and Redis. It supports restaurant and menu discovery, customer orders, live order updates, driver availability and assignment, and driver delivery earnings.

> Order payment processing is not implemented. The app assumes the customer's payment has already been completed.

## Features

- JWT authentication with customer, restaurant owner, and driver roles.
- Restaurant profiles, menu categories, and menu items.
- Server-side order validation and total calculation.
- Order lifecycle: `CONFIRMED → COOKING → READY_FOR_DELIVERY → DELIVERY_MAN_COMING → PICKED_UP → DELIVERED`. Restaurant owners can cancel a confirmed order.
- Socket.IO updates for customers, restaurant owners, and active drivers.
- Driver availability toggle and ready-order feed.
- Delivery history with assignment, pickup, and delivery timestamps.
- Pending driver earning of **60 BDT per claimed delivery**.
- Redis caching for restaurant and menu reads, with cache invalidation on changes.
- PostgreSQL schema and SQL migrations managed with Drizzle.

## Tech stack

- NestJS 12, TypeScript, Node.js (ESM)
- PostgreSQL / Neon Serverless
- Drizzle ORM and Drizzle Kit
- Redis, Docker Compose, and Keyv
- JWT, Socket.IO, class-validator
- Vitest

## Requirements

- Node.js compatible with the dependencies in `package.json`
- Docker with the Compose plugin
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

3. Start Redis:

   ```bash
   docker compose up -d redis
   ```

   Redis is available at `localhost:6379`. Compose stores Redis data in a named volume. Stop Redis with `docker compose down`; remove its data too with `docker compose down -v`.

4. Apply the SQL migrations in `drizzle/` to your database in order. The app expects the schema to exist before it starts.

5. Start the development server:

   ```bash
   npm run start:dev
   ```

The REST API is prefixed with `/api`, for example `http://localhost:3000/api`.

## System design

The NestJS API handles REST requests, authentication, role checks, and business rules. PostgreSQL is the source of truth for users, restaurants, menus, orders, delivery records, and driver earnings. Redis caches selected read-heavy restaurant and menu responses. Socket.IO maintains authenticated client connections and delivers order events to user, restaurant, and active-driver rooms.

```mermaid
flowchart LR
    Customer[Customer app]
    Owner[Restaurant owner app]
    Driver[Driver app]
    API[NestJS API<br/>REST controllers and services]
    WS[Socket.IO gateway<br/>/orders namespace]
    PG[(PostgreSQL<br/>Drizzle ORM)]
    Redis[(Redis cache)]

    Customer -->|REST: place order| API
    Owner -->|REST: restaurant and menu updates| API
    Driver -->|REST: availability and status updates| API
    API <-->|read / write| PG
    API <-->|cache reads / invalidation| Redis
    Customer <-->|JWT-authenticated socket| WS
    Owner <-->|JWT-authenticated socket| WS
    Driver <-->|JWT-authenticated socket| WS
    API -->|order events| WS
    WS -->|order:update| Customer
    WS -->|order:update| Owner
    WS -->|order:ready to active drivers| Driver
```

### Order event flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant API as NestJS API
    participant DB as PostgreSQL
    participant R as Restaurant owner
    participant D as Active drivers

    C->>API: POST /api/orders
    API->>DB: Save order as CONFIRMED
    API-->>R: Socket event order:update
    R->>API: PATCH status COOKING
    API->>DB: Save status
    API-->>C: Socket event order:update
    R->>API: PATCH status READY_FOR_DELIVERY
    API->>DB: Save status
    API-->>C: Socket event order:update
    API-->>D: Socket event order:ready
    D->>API: PATCH status DELIVERY_MAN_COMING (claim)
    API->>DB: Assign driver and create delivery record (60 BDT)
    API-->>C: Socket event order:update
    D->>API: PATCH status PICKED_UP, then DELIVERED
    API->>DB: Save status and delivery timestamps
    API-->>C: Socket event order:update
```

## Database design

The diagram shows the main PostgreSQL tables and their relationships. A delivery record is created when a driver claims an order and stores assignment and completion timestamps plus the pending payout amount and currency.

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email UK
        string role
        boolean is_online
    }
    RESTAURANTS {
        uuid id PK
        uuid owner_id FK
        string name
        string address
    }
    MENU_CATEGORIES {
        uuid id PK
        uuid restaurant_id FK
        string name
    }
    MENU_ITEMS {
        uuid id PK
        uuid restaurant_id FK
        uuid category_id FK
        string name
        decimal price
    }
    ORDERS {
        uuid id PK
        uuid customer_id FK
        uuid restaurant_id FK
        uuid driver_id FK
        string status
        decimal total_amount
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid menu_item_id FK
        decimal quantity
        decimal unit_price
    }
    DELIVERIES {
        uuid id PK
        uuid order_id FK UK
        uuid driver_id FK
        datetime assigned_at
        datetime picked_up_at
        datetime delivered_at
        decimal payout_amount
        string payout_currency
        string payout_status
    }
    REVIEWS {
        uuid id PK
        uuid customer_id FK
        uuid restaurant_id FK
        uuid order_id FK UK
        uuid driver_id FK
        int restaurant_rating
        int driver_rating
    }

    USERS ||--o| RESTAURANTS : owns
    RESTAURANTS ||--o{ MENU_CATEGORIES : has
    RESTAURANTS ||--o{ MENU_ITEMS : offers
    MENU_CATEGORIES ||--o{ MENU_ITEMS : groups
    USERS ||--o{ ORDERS : places
    RESTAURANTS ||--o{ ORDERS : receives
    USERS o|--o{ ORDERS : delivers
    ORDERS ||--|{ ORDER_ITEMS : contains
    MENU_ITEMS ||--o{ ORDER_ITEMS : selected
    ORDERS ||--o| DELIVERIES : tracks
    USERS ||--o{ DELIVERIES : earns
    USERS ||--o{ REVIEWS : writes
    RESTAURANTS ||--o{ REVIEWS : receives
    ORDERS ||--o| REVIEWS : reviewed
```

## Redis caching

Nest's cache manager uses Redis at `REDIS_URL` and defaults to a 60-second TTL. Restaurant details, the default restaurant list, and restaurant menu categories/items are cached. Restaurant and menu writes invalidate the affected cache entries. Order status and driver availability are not cached, so those live values are read from PostgreSQL.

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
| PATCH | `/api/drivers/availability` | Driver | Set availability with `{ "isActive": true }` or `{ "isActive": false }` |
| GET | `/api/drivers/deliveries` | Driver | View delivery and payout history |

Authenticated REST calls use `Authorization: Bearer <JWT>`. Request fields are defined by the DTOs in `src/`.

## Real-time order updates

Connect a Socket.IO client to the `/orders` namespace and provide its JWT in the handshake:

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/orders', {
  auth: { token: jwt },
});

socket.on('order:update', (order) => console.log('Order changed', order));
socket.on('order:ready', (order) => console.log('Ready for delivery', order));
socket.on('orders:ready', (orders) => console.log('Current ready orders', orders));
```

Drivers must be active to receive ready-order broadcasts. On activation, they receive the current ready orders as `orders:ready`; each newly ready order is broadcast as `order:ready`. Status changes are sent as `order:update` to the customer and relevant restaurant and driver rooms.

## Delivery earnings

When a driver claims a ready order, the backend creates a delivery record with the driver, assignment time, payout amount (**60.00**), currency (**BDT**), and payout status (**PENDING**). Pickup and delivery timestamps are saved as the order progresses. Payout execution and administration are not implemented yet.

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

The app includes NestJS Observe integration. To connect an Observe project, run `npx @nestjs/observe link` and follow its prompts. Keep generated credentials private.

## License

This project currently declares `UNLICENSED` in `package.json`.
