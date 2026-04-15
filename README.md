# Primetrade Backend Developer Assignment

A backend-first full-stack submission for the Primetrade.ai internship assignment.

## Stack

- **Backend:** NestJS + Prisma + PostgreSQL
- **Auth:** JWT access tokens + bcrypt password hashing
- **Authorization:** `user` and `admin` roles with explicit RBAC guards
- **Frontend:** React + Vite + TypeScript
- **Docs:** Swagger + Postman collection

## Features

### Backend

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/admin/users` (admin only proof route)
- Full CRUD on `/api/v1/tasks`
- Global validation, versioning, and structured error handling
- PostgreSQL schema + seed data via Prisma
- Swagger docs at `/api/docs`

### Frontend

- Register and login forms
- Protected dashboard
- Task CRUD interface
- Success/error messages surfaced directly from API responses

## Error Contract

The API returns these locked response envelopes:

- `400` → `VALIDATION_ERROR`
- `401` → `UNAUTHORIZED`
- `403` → `FORBIDDEN`
- `404` → `NOT_FOUND`
- `409` → `CONFLICT`
- `500` → `INTERNAL_SERVER_ERROR`

Validation failures include a `details` array. Other errors omit it.

## Local Setup

### 1) Install dependencies

```bash
cd apps/api && npm install
cd ../web && npm install
cd ../..
```

### 2) Configure environment

```bash
cp .env.example .env
```

Default values are already suitable for local development.

### 3) Start PostgreSQL

```bash
npm run db:up
```

### 4) Generate the Prisma client and run migrations

```bash
npm --prefix apps/api run prisma:generate
npm --prefix apps/api run prisma:migrate:dev -- --name init
```

### 5) Seed demo accounts

```bash
npm run db:seed
```

### 6) Start the backend and frontend

In separate terminals:

```bash
npm run dev:api
npm run dev:web
```

- Backend: `http://localhost:3000/api/v1`
- Swagger: `http://localhost:3000/api/docs`
- Frontend: `http://localhost:5173`

## Seeded Accounts

| Role  | Email                    | Password    |
| ----- | ------------------------ | ----------- |
| admin | `admin@primetrade.local` | `Admin123!` |
| user  | `user@primetrade.local`  | `User123!`  |

## Useful Scripts

```bash
npm run build
npm run test
npm run lint
npm run typecheck
npm run db:up
npm run db:down
npm run db:migrate
npm run db:seed
```

## Testing Strategy

Backend tests cover:

- auth registration/login/profile
- duplicate registration conflict handling
- missing/malformed/expired JWT rejection
- admin-only access control
- cross-user `403 FORBIDDEN` task denial
- admin override for task update/delete
- owner-scoped CRUD lifecycle

Run them with:

```bash
npm --prefix apps/api run test
```

## API Documentation

- Swagger UI: `http://localhost:3000/api/docs`
- Postman collection: `postman/Primetrade.postman_collection.json`

## Scalability Note

This codebase starts as a **modular monolith** so the assignment remains easy to run and review. It is intentionally structured so the next scalability steps are straightforward:

1. **Module extraction:** auth, users, and tasks already have clear module boundaries, making them easy to split into services later.
2. **Caching:** read-heavy endpoints such as task listings can add Redis caching without redesigning controller contracts.
3. **Observability:** request logging and a health route are already in place, providing a base for metrics/tracing.
4. **Deployment:** Docker-backed PostgreSQL and env-driven config make container deployment simple.
5. **Horizontal scale:** JWT-based stateless auth allows multiple API instances behind a load balancer.

## Security Note

This assignment intentionally uses **JWT access tokens stored in `sessionStorage`** on the frontend because it keeps the demo simple and easy to verify. For a production deployment, I would move to a short-lived access token + httpOnly refresh-token flow to reduce XSS exposure.
