# AI-Powered Customer Support Platform

A full-stack customer support platform that helps small support teams manage tickets and conversations, with AI-assisted ticket classification, prioritization, summarization, and reply drafting.

The project is being developed as a portfolio MVP with a focus on backend engineering, reliable asynchronous processing, secure APIs, and practical AI integration.

> **Status:** In development — application foundation established; core support workflow and AI integration are planned.

## Problem Statement

Small support teams often spend significant time manually reviewing, categorizing, prioritizing, and responding to customer inquiries. This platform aims to centralize the support workflow and reduce repetitive work through AI assistance while keeping support agents in control of customer-facing decisions.

## MVP Features

### Foundation

- [x] Monorepo setup with npm workspaces
- [x] NestJS REST API and Next.js frontend
- [x] Frontend-to-backend connectivity
- [x] Local PostgreSQL and Prisma integration
- [x] Initial user model and database migration
- [ ] Complete foundation verification and documentation

### Core Support Workflow

- [ ] Customer registration and authentication
- [ ] Role-based access control (Customer, Agent, Admin)
- [ ] Staff account management
- [ ] Ticket creation, assignment, and status management
- [ ] Two-way ticket conversations
- [ ] Ticket search, filtering, and pagination
- [ ] Ticket activity history
- [ ] Customer portal and staff dashboard

### AI Assistance

- [ ] AI-assisted category, priority, and summary suggestions
- [ ] AI-generated reply drafts with human review and approval
- [ ] Background job processing using Redis and BullMQ
- [ ] Retries, failure recovery, and idempotent processing

### Engineering and Delivery

- [ ] Automated tests and API documentation
- [ ] Security checks, structured logging, and AI evaluation
- [ ] Docker Compose setup and CI/CD with GitHub Actions
- [ ] AWS deployment and demonstration

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Node.js, NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma ORM 7 |
| Authentication | Better Auth, PostgreSQL-backed sessions, HttpOnly cookies; RBAC planned |
| Job queue (planned) | Redis, BullMQ |
| AI integration (planned) | Hosted LLM API, structured output validation |
| Testing | Jest, Supertest; Playwright and k6 planned |
| Deployment (planned) | Docker Compose, GitHub Actions, AWS EC2 |

## Architecture

The project follows a modular monolith architecture with a separately running background worker planned for asynchronous AI processing.

### Current Foundation

```mermaid
flowchart LR
    U[Browser] --> F[Next.js]
    F -->|REST API| A[NestJS]
    A --> P[Prisma]
    P --> D[(PostgreSQL)]
```

### Target MVP Architecture

```mermaid
flowchart TD
    U[Customer / Agent / Admin] --> F[Next.js]
    F -->|REST API| A[NestJS API]
    A -->|Persist ticket and job intent| D[(PostgreSQL)]
    D --> J[Job dispatcher]
    J --> Q[(Redis / BullMQ)]
    Q --> W[Background worker]
    W <-->|AI request and response| L[LLM provider]
    W -->|Persist validated suggestions and job status| D
```

Key design principles:

- PostgreSQL is the source of truth for application data.
- NestJS owns business logic, authorization, and database access.
- AI processing must not block ticket creation or normal support operations.
- AI suggestions remain private until explicitly reviewed and applied by authorized staff.
- AI-generated replies are never sent automatically.
- The MVP avoids unnecessary microservices, Kubernetes, and model fine-tuning.

## Repository Structure

```text
ai-support-platform/
├── apps/
│   ├── api/                 # NestJS backend
│   │   ├── prisma/          # Database schema and migrations
│   │   ├── src/             # Backend modules
│   │   └── test/            # API tests
│   └── web/                 # Next.js frontend
│       └── src/
├── package.json             # npm workspace configuration
├── package-lock.json
└── README.md
```

A background worker, shared packages, infrastructure configuration, and project documentation will be added as development progresses.

## Getting Started

### Prerequisites

- Node.js 22.22.1+ or 24 LTS (24 LTS recommended; installed validation: 24.21.0)
- npm
- Git
- PostgreSQL installed and running locally
- PostgreSQL CLI (`psql`) or pgAdmin

Docker and Redis are not required for the current local development stage.

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/AmiruHoradagoda/ai-support-platform.git
cd ai-support-platform
npm install
```

### 2. Configure PostgreSQL

Preserve the original `ai_support` and `ai_support_shadow` databases. Better Auth development uses a separate pair. Create them only if they do not already exist, with your existing development database owner:

```
CREATE DATABASE ai_support_better_auth OWNER support_user;
CREATE DATABASE ai_support_ba_shadow OWNER support_user;
```

The shadow database must remain separate: Prisma development commands may reset it.

### 3. Configure Environment Variables

Copy `apps/api/.env.example` to `apps/api/.env` and replace its placeholders. Keep the isolated database names. URL-encode reserved characters in database passwords. Generate a random `BETTER_AUTH_SECRET` of at least 32 characters; never commit it. Configure explicit backend and frontend origins using `BETTER_AUTH_URL` and `FRONTEND_URL`.

Create `apps/web/.env.local`:

```
API_BASE_URL=http://localhost:3001
```

### 4. Apply Database Migrations

Inspect pending SQL before applying migrations. From the repository root:

```
npm run db:migrate --workspace=apps/api
cd apps/api
npx prisma generate
cd ../..
```

The migration script verifies the isolated local target before running Prisma. Do not run this migration history against the original database: the already-applied historical adoption migration drops the original users table. Its checksum is preserved; a subsequent correction restores the physical `users` table name and adds integrity constraints in the isolated database. No reset is required.

Step 2.2C mounts Better Auth inside NestJS using the existing PrismaService. The backend build and start commands below use the runtime integration.

### 5. Start the Application

Run these commands in two separate terminals from the repository root.

**Backend:**

```bash
npm run start:dev --workspace=apps/api
```

**Frontend:**

```bash
npm run dev --workspace=apps/web
```

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend | http://localhost:3001 |
| API liveness | http://localhost:3001/health |
| Database readiness | http://localhost:3001/health/ready |

## Database Management

Run Prisma CLI commands from `apps/api`.

| Command | Purpose |
| --- | --- |
| `npx prisma validate` | Validate the Prisma schema |
| `npx prisma migrate status` | Check migration status |
| `npm run db:migrate` | Verify the isolated target and apply reviewed migrations |
| `npx prisma generate` | Generate Prisma Client |
| `npx prisma studio` | Inspect database records |

Database schema changes are managed through version-controlled migrations rather than manual table modifications. Generate Prisma Client before building or testing if it is missing or outdated.

## Testing and Build

Run from the repository root with the development environment configured:

```bash
# Backend unit tests
npm run test --workspace=apps/api

# Backend end-to-end tests
npm run test:e2e --workspace=apps/api

# Backend build
npm run build --workspace=apps/api

# Frontend lint and build
npm run lint --workspace=apps/web
npm run build --workspace=apps/web
```

End-to-end tests may require a running local PostgreSQL database. Test results and performance measurements will be documented after verification.

## Better Auth Configuration (Step 2.2B)

`src/auth/auth.config.ts` exports the shared policy factory. `auth.schema.ts` remains a CLI-only entry point. Runtime integration is described below.

*   Email/password: 15-128 characters, Argon2id (memory 19456 KiB, time 2, parallelism 1), no automatic sign-in. Email verification delivery is deferred for local development.
*   Server-controlled `role` and `active`: public creation always uses CUSTOMER/true; public updates cannot change them. PostgreSQL independently enforces the three allowed role values with `users_role_check`.
*   Sessions: PostgreSQL, fixed 24 hours, refresh disabled, cookie cache disabled, UUID IDs, `ai-support` cookie prefix.
*   Explicit trusted backend/frontend origins; required secret; HTTPS origins in production; enabled in-memory rate limiting for one development instance.
*   Prisma `String` role replaces the original Prisma enum. Provider/account identity pairs are unique. User deletion cascades to sessions and accounts.
*   CommonJS output is retained with TypeScript NodeNext and Node 24's ESM interoperability. No whole-project ESM conversion is needed.

Generate a comparison schema into a temporary location without overwriting the application schema:

```
cd apps/api
npm run auth:schema -- --output /path/to/temporary/schema.prisma
npm run test:auth-config
npm run test:db-integrity
```

The pinned `auth` CLI matches Better Auth 1.7.30. The older `@better-auth/cli` package is deprecated. Generated output is a comparison aid: retain application mappings, indexes, and CHECK-constraint migrations. The integrity test only accepts the isolated database and rolls back all test rows.

**Existing database finding:** At review time, `ai_support` already recorded the adoption migration as applied on 2026-12-07 and contained `user` instead of `users`. This work does not modify that database or restore previously removed users. Recovery of historical users requires an existing backup. The original and adoption migration files remain unchanged.

## Better Auth Runtime (Step 2.2C)

The installed community integration `@thallesp/nestjs-better-auth@2.8.0` supports `forRootAsync`. AuthModule injects the existing NestJS-managed PrismaService into `createAuth`, creating one Better Auth instance per application without a second runtime client or pool. PrismaService retains connection and shutdown ownership. No dependency upgrade or ESM conversion was needed; the installed Node 24, TypeScript NodeNext/CommonJS, NestJS 11 and Jest setup were validated together.

```mermaid
flowchart LR
    Browser -->|/api/auth/* raw body| Bridge[Better Auth NestJS integration]
    Bridge --> Auth[Shared Better Auth instance]
    Auth --> Prisma[Injected PrismaService]
    Browser -->|/users/me| Guard[Global session guard]
    Guard --> Users[Current active-account check and safe projection]
    Users --> Prisma
    Prisma --> DB[(ai_support_better_auth)]
```

Bootstrap disables Nest's default body parser. The integration supplies JSON and URL-encoded parsing for ordinary routes while leaving auth request streams untouched. `configureApplication` installs the shared ValidationPipe, redacted exception responses and shutdown hooks. CORS allows credentials only for the explicit backend/frontend trusted origins. Keep `BETTER_AUTH_URL=http://localhost:3001`, `FRONTEND_URL=http://localhost:3000`, `NODE_ENV=development` and `PORT=3001` for local development; the existing .env.example documents every required value. HTTPS origins are required in production, where public registration is disabled.

### HTTP contract

| Method | Endpoint | Behavior |
| --- | --- | --- |
| POST | /api/auth/sign-up/email | Creates User and credential Account; returns a user and null token; no signed-in session |
| POST | /api/auth/sign-in/email | Verifies credentials and current active status; persists a session and sets its signed cookie |
| GET | /api/auth/get-session | Reads a valid cookie and persisted session; invalid/expired/revoked sessions return null |
| POST | /api/auth/sign-out | Deletes the persisted session and clears its cookie; send an empty JSON object |
| GET | /users/me | Requires a session; returns only id, name, email, role and current active status |
| GET | /, /health, /health/ready | Explicitly public routes; readiness checks the database |

Registration body:

```json
{"name":"Example Customer","email":"customer@example.com","password":"ExamplePassword123!"}
```

Login body:

```json
{"email":"customer@example.com","password":"ExamplePassword123!"}
```

Use an allowed Origin header on browser-style writes and retain the issued cookies. Better Auth 1.7.30 returns a generic 200 response for duplicate sign-up with this policy to prevent email enumeration; no extra User or Account is created. Its built-in login response includes a token; the custom /users/me endpoint never exposes tokens or credential data. The obsolete /auth/register endpoint was removed.

### Session and account boundaries

Sessions expire 24 hours after creation with no automatic refresh or cookie cache. The `ai-support.session_token` cookie is HttpOnly, SameSite=Lax and Path=/; Secure is enabled for HTTPS and intentionally absent on HTTP localhost. Logout invalidates the database session immediately. Invalid, expired and revoked cookies cannot access protected routes.

The integration's global guard protects routes by default. Explicit AllowAnonymous decorators preserve public root and health routes. A session-create database hook rejects inactive or missing users. UsersService separately reads current account state before returning /users/me, so disabling an account also blocks reuse of an older session. Full RBAC and staff/session-revocation workflows remain deferred.

Role and active are server-controlled on both public registration and profile updates. Auth CSRF and origin checks remain explicitly enabled, including under NODE_ENV=test. Future business write endpoints need their own CSRF protection; the auth integration does not provide it for arbitrary controllers. In-memory rate limiting suits one development process. Proxy deployment must establish trusted client-IP forwarding and a shared limiter before scaling. Auth/ORM error payload logging is disabled/redacted to keep credentials and session data out of logs; operational diagnostics should later use a structured redaction policy.

### Build, run and test

From the repository root:

```bash
npm run build --workspace=apps/api
npm run start:prod --workspace=apps/api
```

Prisma generation and the reviewed migrations must already be current. The build includes only src and emits dist/main.js; CLI/schema-generation files are excluded from the runtime build. Development watch mode remains available through `npm run start:dev --workspace=apps/api`.

```bash
npm run test --workspace=apps/api -- --runInBand
npm run test:e2e --workspace=apps/api
npm run test:auth-config --workspace=apps/api
npm run test:db-integrity --workspace=apps/api
npm run lint:check --workspace=apps/api
npm run format:check --workspace=apps/api
```

The e2e script runs both existing Jest HTTP tests and the database-backed auth contract. Auth e2e accepts only local ai_support_better_auth. It injects an interactive transaction client into the real AppModule, wraps nested auth transactions with savepoints, and unconditionally rolls back all synthetic records. Before/after table counts verify cleanup. No migrations, resets, truncation, schema deletion or committed test-account cleanup run. The ordinary parsing probe exists only in tests. Synthetic forwarded IPs keep independent rate-limit cases separate; the rate-limit test deliberately reuses one IP. Security policy is not disabled for testing. Do not run this suite concurrently with application writers, since its count comparison assumes a stable database.

See [ADR-001](docs/adr/ADR-001-better-auth.md) for the integration decision. Frontend authentication, production deployment, full RBAC, OAuth, MFA and password-reset delivery remain outside this milestone.

## Development Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| 1 | Application foundation | Verification in progress |
| 2 | Core support workflow | Planned |
| 3 | AI integration and background processing | Planned |
| 4 | Testing, security, and engineering quality | Planned |
| 5 | Deployment and portfolio showcase | Planned |

## Scope and Limitations

This is a single-organization portfolio MVP, not a production-ready SaaS platform. Multi-tenancy, billing, external messaging integrations, knowledge-base RAG, and autonomous AI agents are outside the initial scope. Use synthetic customer data during development and demonstrations.

## Author

[Amiru Horadagoda](https://github.com/AmiruHoradagoda)
