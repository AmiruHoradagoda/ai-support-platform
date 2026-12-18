# AI-Powered Customer Support Platform

A full-stack customer support platform that helps small support teams manage tickets and conversations, with AI-assisted ticket classification, prioritization, summarization, and reply drafting.

The project is being developed as a portfolio MVP with a focus on backend engineering, reliable asynchronous processing, secure APIs, and practical AI integration.

> **Status:** In development: backend authentication, staff management, tickets, activity history, messaging, and realtime delivery are implemented. Frontend support workflows and AI integration remain planned.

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

- [x] Backend customer registration and session authentication
- [x] Backend role-based access control (Customer, Agent, Admin)
- [x] Staff account management
- [x] Ticket creation, assignment, and status management
- [x] Two-way ticket conversations
- [x] Ticket search, filtering, and pagination
- [x] Ticket activity history
- [x] Authenticated realtime message and ticket-status delivery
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
| Authentication | Better Auth, PostgreSQL-backed sessions, HttpOnly cookies and database-backed RBAC |
| Job queue (planned) | Redis, BullMQ |
| AI integration (planned) | Hosted LLM API, structured output validation |
| Testing | Jest, Supertest, Node.js test runner, Socket.IO client; Playwright and k6 planned |
| Realtime | Socket.IO, NestJS gateways, in-process events |
| Deployment (planned) | Docker Compose, GitHub Actions, AWS EC2 |

## Architecture

The project follows a modular monolith architecture with a separately running background worker planned for asynchronous AI processing.

### Current Foundation

```mermaid
flowchart LR
    U[Browser] --> F[Next.js]
    F -->|REST API| A[NestJS]
    F <-->|Socket.IO /support| A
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

The auth runtime and integrity tests require the isolated local PostgreSQL database. Run the validation commands after source changes before merging; test counts change as coverage grows. The manual realtime delivery test below also requires a running API and a valid session. These checks do not cover frontend authentication or production deployment.

## Better Auth Configuration (Step 2.2B)

`src/auth/auth.config.ts` exports the shared policy factory. `auth.schema.ts` remains a CLI-only entry point. Runtime integration is described below.

*   Email/password: 8-128 characters, Argon2id (memory 19456 KiB, time 2, parallelism 1), no automatic sign-in. Email verification delivery is deferred for local development.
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

The integration's global authentication guard protects routes by default. The application's `@Public()` decorator combines Better Auth's anonymous metadata with application public-route metadata to preserve public root and health routes. A session-create database hook rejects inactive or missing users. Global application guards then load the current database user, check roles and enforce business CSRF. Staff management and administrative account disabling/bulk session revocation remain deferred to B04.

Role and active are server-controlled on both public registration and profile updates. Auth CSRF and origin checks remain explicitly enabled, including under NODE_ENV=test. The mounted `/api/auth/*` routes bypass Nest business guards, so the auth HTTP handler separately checks current account status and role for existing sessions. Logout remains available to disabled users and retains Better Auth's origin/CSRF checks. Direct server-side `auth.api.*` calls do not pass through this HTTP wrapper.

In-memory rate limiting suits one development process. Proxy deployment must establish trusted client-IP forwarding and a shared limiter before scaling. Auth/ORM error payload logging is disabled/redacted to keep credentials and session data out of logs; operational diagnostics should later use a structured redaction policy.

### Authorization and current-user context

Business requests execute in this order: Better Auth session authentication, `ActiveUserGuard`, `RolesGuard`, `CsrfGuard`, validation, then the controller/service.

- `ROLES` and the `Role` union define CUSTOMER, AGENT and ADMIN. Prisma retains a String role field and PostgreSQL enforces its CHECK constraint. Unknown database roles fail closed.
- `ActiveUserGuard` derives identity from the validated session and loads the current database profile. `@CurrentUser()` reuses that request context without a second profile query. It exposes only id, name, email, role and active.
- Use the application's `@Roles(ROLES.AGENT, ROLES.ADMIN)` decorator to allow any listed role. Method metadata replaces controller metadata; an empty list denies everyone. ADMIN has no implicit bypass.
- Protected endpoints without role restrictions accept any active authenticated application role. Effective public metadata combined with role restrictions returns 403.
- Missing, invalid, expired or revoked sessions return 401. A valid session belonging to a disabled account returns 403. Deleted accounts normally have their sessions removed by database cascade.
- Ticket and message services enforce ownership and assignment through `TicketAccessService`. Role checks alone do not complete object-level authorization.

### Business CSRF and CORS contract

`configureApplication` owns credentialed CORS for the explicit `BETTER_AUTH_URL` and `FRONTEND_URL` origins. The integration's automatic CORS configuration is disabled. Allowed headers include Content-Type, Authorization and X-CSRF-Protection; allowed methods include PATCH and OPTIONS.

For unsafe NestJS business requests:

- Send an exact allowed `Origin` and `X-CSRF-Protection: 1`.
- Missing, untrusted and literal `null` origins are rejected, even with the custom header. Postman/API clients must supply Origin too.
- Requests carrying a body must use `Content-Type: application/json`; form, multipart and text bodies are rejected with 415. Bodyless requests, including DELETE, do not require a content type.
- GET, HEAD and OPTIONS are exempt from the business CSRF guard. Keep GET/HEAD read-only. CORS handles preflight requests; untrusted origins receive no allow-origin header.

Better Auth's mounted endpoints use their own origin/CSRF handling and do not require the business custom header. Browser clients must send cookies with `credentials: 'include'`. The constant custom header is not a secret token; protection depends on strict origins/CORS and browser header restrictions. XSS or a compromised trusted origin can defeat this defense.

### Postman: registration, login and logout

Use `Content-Type: application/json` and `Origin: http://localhost:3000` on auth writes. Register through `POST http://localhost:3001/api/auth/sign-up/email` with the registration body above. A null token is expected because automatic sign-in is disabled. Public signup always assigns CUSTOMER, regardless of the user's name or email.

Then log in:

```http
POST http://localhost:3001/api/auth/sign-in/email
Content-Type: application/json
Origin: http://localhost:3000

{"email":"customer@example.com","password":"ExamplePassword123!"}
```

Keep Postman's cookie jar enabled. The response sets `ai-support.session_token`; inspect the response's Set-Cookie header or Cookies under localhost. Use localhost consistently rather than alternating with 127.0.0.1. `GET http://localhost:3001/users/me` sends the cookie automatically and needs no Bearer token or CSRF header.

Log out with `POST http://localhost:3001/api/auth/sign-out`, the same JSON/Origin headers and body `{}`. A successful response is `{"success":true}`; subsequent protected requests return 401.

For business writes, retain the session cookie and send the allowed Origin, JSON body and `X-CSRF-Protection: 1`. The security probe endpoints are registered only by tests and are absent from the application module.

### Initial local administrator

Public registration cannot grant ADMIN. After registering an account, the local bootstrap command can promote an existing active CUSTOMER whose UUID and email match:

```bash
npm run admin:provision --workspace=apps/api -- <user-uuid> <registered-email>
```

This command changes the database. It only accepts the isolated local `ai_support_better_auth` target, rejects production and refuses to run when an ADMIN already exists. Promotion runs in a serializable transaction and deletes the promoted user's existing sessions; sign in again afterward. This is an initial local bootstrap tool, not staff account management.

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

The e2e script runs both existing Jest HTTP tests and the database-backed auth contract. Auth e2e accepts only local ai_support_better_auth. It injects an interactive transaction client into the real AppModule, wraps nested auth transactions with savepoints, and unconditionally rolls back all synthetic records. Before/after table counts verify cleanup. The separate concurrency case uses real database connections, creates isolated fixtures, and deletes only those fixtures in a finally block. No migrations, resets, truncation or schema deletion run. The ordinary parsing probe exists only in tests. Synthetic forwarded IPs keep independent rate-limit cases separate; the rate-limit test deliberately reuses one IP. Security policy is not disabled for testing. Do not run this suite concurrently with application writers, since its count comparison assumes a stable database.

Authentication policy tests are in `apps/api/test/auth-config.test.cjs`. Mocked HTTP access-policy tests are in `app.e2e-spec.ts`. Real session/password/database tests are in `auth-runtime.test.cjs`, with setup and rollback helpers in `test/helpers/auth-runtime.cjs`. These use NestJS's existing `Test.createTestingModule()` utilities. No separate production testing module is needed.

Frontend authentication, production deployment, OAuth, MFA, email-verification delivery and password-reset delivery remain outside the current implementation.

## Tickets, Messaging and Realtime Delivery

All business endpoints require an active authenticated session. Business writes also require the allowed `Origin`, `X-CSRF-Protection: 1`, and a JSON content type when sending a body.

### REST endpoints

| Method | Endpoint | Access / purpose |
| --- | --- | --- |
| POST | `/tickets` | Customer creates a ticket; returns 201 |
| GET | `/tickets` | Customer lists their own tickets |
| GET | `/tickets/queue` | Agent/admin queue |
| GET | `/tickets/:ticketId` | Owner or staff reads ticket details |
| POST | `/tickets/:ticketId/claim` | Agent claims an available ticket; returns 200 |
| PATCH | `/tickets/:ticketId/assign` | Admin assigns an active agent using `{ "agentId": "UUID" }` |
| PATCH | `/tickets/:ticketId/status` | Assigned agent/admin changes status using `{ "status": "IN_PROGRESS" }` |
| PATCH | `/tickets/:ticketId/classification` | Assigned agent/admin updates priority and/or category |
| GET | `/tickets/:ticketId/activity` | Agent/admin reads paginated activity history |
| POST | `/tickets/:ticketId/messages` | Owner, assigned agent or admin sends a message; returns 201 |
| GET | `/tickets/:ticketId/messages` | Owner or staff reads message history |

Create a ticket while signed in as a customer:

```http
POST http://localhost:3001/tickets
Content-Type: application/json
Origin: http://localhost:3000
X-CSRF-Protection: 1
Cookie: ai-support.session_token=<signed-cookie-value>

{
  "subject": "Unable to access my account",
  "description": "I cannot log in to my account and need assistance."
}
```

Use the returned `id` for subsequent ticket requests. Send messages with `{ "body": "Please help me resolve this issue." }`. Message bodies are trimmed and must contain 1-5000 characters. Closed tickets reject new messages. Message history accepts `limit` (1-100, default 20) and an optional message UUID `cursor`, returning `data` and `meta.hasMore` / `meta.nextCursor`.

Ticket lists support `page`, `limit`, `search`, `status`, `priority`, `category`, `sortBy` (`createdAt`, `updatedAt`, `priority`) and `sortOrder` (`asc`, `desc`). The staff queue also accepts `assignment=assigned` or `assignment=unassigned`.

### Socket.IO contract

Connect a Socket.IO client to `http://localhost:3001/support` with the authenticated session cookie and origin `http://localhost:3000`. Browser clients should enable credentials. The gateway currently uses this explicit localhost origin. Clients authenticate during connection; room delivery rechecks the current session and ticket read access.

| Event | Direction | Contract |
| --- | --- | --- |
| `support.ready` | Server to client | Connected socket ID |
| `support.ping` | Client to server | Acknowledgement `{ "status": "pong" }` |
| `ticket.join` | Client to server | Send `{ "ticketId": "UUID" }`; authorized clients receive a `joined` acknowledgement |
| `ticket.leave` | Client to server | Send `{ "ticketId": "UUID" }`; receive a `left` acknowledgement |
| `message.created` | Server to ticket room | Saved message payload |
| `ticket.status.changed` | Server to ticket room | Ticket ID, status and update timestamp |

Messages are saved through REST before the service publishes a realtime event. Activity records are written in the same transaction as the business change. Realtime notifications use in-process events and are best effort; delivery failure does not undo the saved change. Fetch REST history after reconnecting; durable replay and multi-instance broadcasting are not implemented.

### Manual realtime delivery test

Start the API in one terminal. In a second PowerShell terminal, run from `apps/api`:

```powershell
$env:SUPPORT_TEST_TICKET_ID = (Read-Host "Existing test ticket UUID").Trim()
$cookieValue = (Read-Host "Session cookie value without the cookie name").Trim()
$env:SUPPORT_TEST_COOKIE = "ai-support.session_token=$cookieValue"

try {
    node --test .\test\realtime-delivery.integration.cjs
} finally {
    Remove-Item Env:SUPPORT_TEST_COOKIE -ErrorAction SilentlyContinue
    Remove-Item Env:SUPPORT_TEST_TICKET_ID -ErrorAction SilentlyContinue
    Remove-Variable cookieValue
}
```

Use an existing ticket that is not closed and a session belonging to its owner, assigned agent, or an admin. Copy the complete signed cookie value from the login response without decoding it. This test writes a real message and activity record; it does not roll them back. Use a development test ticket. `SUPPORT_TEST_COOKIE` and `SUPPORT_TEST_TICKET_ID` are test-process inputs, not required application environment variables.

From the repository root, the test path is `apps/api/test/realtime-delivery.integration.cjs`; inside `apps/api`, use `./test/realtime-delivery.integration.cjs`. Likewise, run `npm run start:dev` inside `apps/api`, or `npm run start:dev --workspace=apps/api` from the root.

If the test fails:

- `Test ticket ID required`: set the variables in the same terminal before running the test.
- `websocket error` with `ECONNREFUSED`: start the API and check its startup output and port.
- `Authentication required`: use a valid session cookie including the cookie name.
- HTTP 403 when creating a ticket: sign in as a customer; agents/admins cannot create customer tickets.
- Delivery timeout: check API event-handler logs and restart the API after gateway changes.

## Development Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| 1 | Application foundation and backend authentication | Implemented; merge checks required |
| 2 | Core support workflow | Backend staff management, tickets, activity history, messaging and realtime delivery implemented; frontend pending |
| 3 | AI integration and background processing | Planned |
| 4 | Testing, security, and engineering quality | Backend automated checks implemented; broader coverage and delivery checks ongoing |
| 5 | Deployment and portfolio showcase | Planned |

## Scope and Limitations

This is a single-organization portfolio MVP, not a production-ready SaaS platform. Multi-tenancy, billing, external messaging integrations, knowledge-base RAG, and autonomous AI agents are outside the initial scope. Use synthetic customer data during development and demonstrations.

## Author

[Amiru Horadagoda](https://github.com/AmiruHoradagoda)
