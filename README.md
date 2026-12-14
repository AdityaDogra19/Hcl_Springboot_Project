# FoodDash 🍔

A full-stack, Swiggy/Zomato-style **food delivery platform** — React + Spring Boot + PostgreSQL (Supabase).

Four roles (Customer, Restaurant Owner, Delivery Partner, Admin), full ordering flow, live order
tracking, menu management, delivery assignment, admin approvals, and ratings. The database is
auto-seeded with demo accounts and sample restaurants on first run.

## Tech stack
- **Frontend:** React 19 + Vite, React Router, Axios, Bootstrap 5 (custom food-delivery theme)
- **Backend:** Java 21, Spring Boot 3.3, Spring Data JPA, Spring Security (JWT), Bean Validation
- **Database:** PostgreSQL (Supabase). Schema is created automatically by Hibernate (`ddl-auto: update`).

## Setup & Run

Java 21 is required. If installed via Homebrew, point Maven at it:
`export JAVA_HOME=/opt/homebrew/opt/openjdk@21`

1. **Start the Backend** (auto-creates tables and seeds demo data on first run):
   ```bash
   cd backend
   export DB_URL="jdbc:postgresql://aws-0-us-east-1.pooler.supabase.com:5432/postgres"
   export DB_USER="postgres.iutodhheampmerdkmfnp"
   export DB_PASSWORD="SuperSecretFoodDash2026!"
   mvn spring-boot:run
   ```
   Runs on http://localhost:8080. These are also the defaults in `application.yml`, so
   `mvn spring-boot:run` works with no env vars set.

   > **Connection note:** Use the Supabase **pooler** host above (IPv4, `...pooler.supabase.com`).
   > The direct host `db.<ref>.supabase.co` is IPv6-only and is unreachable on many networks —
   > using it causes `SQLState 08001 / "Network is unreachable"`. The pooler avoids this.

2. **Start the Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Runs on http://localhost:5173 (Vite picks the next free port if taken).

## Demo Credentials (auto-created on first backend start)
| Role | Email | Password |
|------|-------|----------|
| Customer | `customer@fooddash.com` | `customer` |
| Restaurant Owner | `owner@fooddash.com` | `owner` |
| Delivery Partner | `delivery@fooddash.com` | `delivery` |
| Admin | `admin@fooddash.com` | `admin` |

The login screen also has **one-click demo login** buttons for each role.

## Features
- **Customer:** browse restaurants, search + filters (cuisine, veg-only, rating, sort), restaurant
  menus, per-restaurant cart, checkout with address + payment (COD / mock online), **live order
  tracking** (status stepper that polls in real time), order history, reorder, and reviews.
- **Restaurant Owner:** create/edit restaurant, open/close toggle, menu category + item CRUD,
  live incoming orders with status advancement (Accept → Preparing → Ready), and a stats overview.
- **Delivery Partner:** delivery queue (pickup + drop), accept order, mark Out-for-delivery /
  Delivered, earnings summary.
- **Admin:** approve/reject restaurants, view all users / restaurants / orders, platform stats.

New restaurants start **unapproved** and only appear to customers after an admin approves them.
Bill math: item total + ₹40 delivery fee + 5% tax. Restaurant ratings recompute on each new review.

## Project structure
```
backend/   Spring Boot API (com.fooddash: domain, controller, service, security, config)
frontend/  React app (src: pages, components, context, api)
supabase/  Supabase project config + migrations
```

## API overview
- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Public: `GET /api/restaurants`, `GET /api/restaurants/{id}`, `GET /api/restaurants/cuisines`
- Customer: `/api/cart/**`, `/api/orders/**`, `/api/addresses/**`
- Owner: `/api/owner/**`  ·  Delivery: `/api/delivery/**`  ·  Admin: `/api/admin/**`

## Environment Variables
- `DB_URL`, `DB_USER`, `DB_PASSWORD` — PostgreSQL connection (defaults to local Postgres if unset)
- `jwt.secret` — signing secret (default provided in `application.yml`)
- `jwt.expiration` — token validity in ms (default 86400000 = 1 day)

> Notes: JWT is used for auth; role checks are enforced on the backend (`@PreAuthorize`) and frontend
> (protected routes). Payments and GPS tracking are intentionally mocked. Both are easy to extend.
