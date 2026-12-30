# AI-Powered Customer Support Platform

A full-stack customer support platform that helps small support teams manage tickets and conversations, with AI-assisted ticket classification, prioritization, summarization, and reply drafting.

The project is being developed as a portfolio MVP with a focus on backend engineering, reliable asynchronous processing, secure APIs, and practical AI integration.

> **Status:** In development: backend authentication, staff management, tickets, activity history, messaging, realtime delivery, and Gemini-backed AI jobs with human review are implemented. Frontend authentication, customer ticket management, the agent ticket workspace, and realtime ticket conversations are implemented. The agent AI Assistant UI is implemented; full admin workflows and production deployment remain planned.

## Problem Statement

Small support teams often spend significant time manually reviewing, categorizing, prioritizing, and responding to customer inquiries. This platform aims to centralize the support workflow and reduce repetitive work through AI assistance while keeping support agents in control of customer-facing decisions.

## MVP Features

### Foundation

*   Monorepo setup with npm workspaces
*   NestJS REST API and Next.js frontend
*   Frontend-to-backend connectivity
*   Local PostgreSQL and Prisma integration
*   Initial user model and database migration
*   Complete foundation verification and documentation

### Core Support Workflow

*   Backend customer registration and session authentication
*   Backend role-based access control (Customer, Agent, Admin)
*   Staff account management
*   Ticket creation, assignment, and status management
*   Two-way ticket conversations with customer/agent message history and sending
*   Ticket search, filtering, and pagination
*   Ticket activity history
*   Authenticated realtime message and ticket-status delivery with frontend room subscriptions and polling fallback
*   Customer portal: ticket creation, filtering, pagination and details
*   Agent workspace: ticket queue, assignment filtering, claiming, status/classification updates and activity history
*   Frontend registration, login, logout and role-based dashboard navigation
*   Admin dashboard shell; management screens remain planned

### AI Assistance

*   AI-assisted category, priority, and summary suggestions
*   AI-generated reply drafts with human review and approval
*   Agent AI Assistant UI: job monitoring, triage/reply review, approved sending and manual retries
*   Background job processing using Redis and BullMQ
*   Retries, failure recovery, and idempotent processing

### Engineering and Delivery

*   Automated tests and API documentation
*   Security checks, structured logging, and AI evaluation
*   Docker Compose setup and CI/CD with GitHub Actions
*   AWS deployment and demonstration

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod, Zustand |
| Backend | Node.js, NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma ORM 7 |
| Authentication | Better Auth, PostgreSQL-backed sessions, HttpOnly cookies and database-backed RBAC |
| Job queue | Redis, BullMQ |
| AI integration | Gemini via Google Gen AI SDK, JSON Schema and Zod validation |
| Testing | Jest, Supertest, Node.js test runner, Socket.IO client; Playwright and k6 planned |
| Realtime | Socket.IO, NestJS gateways, in-process events |
| Deployment (planned) | Docker Compose, GitHub Actions, AWS EC2 |

## Architecture

The project follows a modular monolith architecture with a separate background worker for asynchronous AI processing.

### Current Foundation

```
flowchart LR
    U[Browser] --> F[Next.js]
    F -->|REST API| A[NestJS]
    F <-->|Socket.IO /support| A
    A --> P[Prisma]
    P --> D[(PostgreSQL)]
```

### AI Processing Architecture

```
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

*   PostgreSQL is the source of truth for application data.
*   NestJS owns business logic, authorization, and database access.
*   AI processing must not block ticket creation or normal support operations.
*   AI suggestions remain private until explicitly reviewed and applied by authorized staff.
*   AI-generated replies are never sent automatically.
*   The MVP avoids unnecessary microservices, Kubernetes, and model fine-tuning.

## Repository Structure

```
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

The API and worker have separate entry points in `apps/api/src/main.ts` and `apps/api/src/worker-main.ts`. AI provider adapters and prompts live in `src/ai/`; job APIs, queue integration and lifecycle management live in `src/ai-jobs/`. Shared packages and deployment infrastructure remain planned.

## Getting Started

### Prerequisites

*   Node.js 22.22.1+ or 24 LTS (24 LTS recommended; installed validation: 24.21.0)
*   npm
*   Git
*   PostgreSQL installed and running locally
*   PostgreSQL CLI (`psql`) or pgAdmin

Redis and a Gemini API key are required to process AI jobs. The HTTP API can run without the AI worker. Docker is optional for running Redis locally.

### 1\. Clone and Install Dependencies

```
git clone https://github.com/AmiruHoradagoda/ai-support-platform.git
cd ai-support-platform
npm install
```

### 2\. Configure PostgreSQL

Preserve the original `ai_support` and `ai_support_shadow` databases. Better Auth development uses a separate pair. Create them only if they do not already exist, with your existing development database owner:

```
CREATE DATABASE ai_support_better_auth OWNER support_user;
CREATE DATABASE ai_support_ba_shadow OWNER support_user;
```

The shadow database must remain separate: Prisma development commands may reset it.

### 3\. Configure Environment Variables

Copy `apps/api/.env.example` to `apps/api/.env` and replace its placeholders. Keep the isolated database names. URL-encode reserved characters in database passwords. Generate a random `BETTER_AUTH_SECRET` of at least 32 characters; never commit it. Configure explicit backend and frontend origins using `BETTER_AUTH_URL` and `FRONTEND_URL`.

Create `apps/web/.env.local`:

```
API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3001
```

`API_BASE_URL` is used by the existing server-side API helper. `NEXT_PUBLIC_API_URL` is required by the browser API client and Better Auth client. Keep both pointed at the same backend; the public value is an API origin, never a secret. Restart the frontend after changing it.

### 4\. Apply Database Migrations

Inspect pending SQL before applying migrations. From the repository root:

```
npm run db:migrate --workspace=apps/api
cd apps/api
npx prisma generate
cd ../..
```

The migration script verifies the isolated local target before running Prisma. Do not run this migration history against the original database: the already-applied historical adoption migration drops the original users table. Its checksum is preserved; a subsequent correction restores the physical `users` table name and adds integrity constraints in the isolated database. No reset is required.

Step 2.2C mounts Better Auth inside NestJS using the existing PrismaService. The backend build and start commands below use the runtime integration.

### 5\. Start the Application

Run these commands in two separate terminals from the repository root.

**Backend:**

```
npm run start:dev --workspace=apps/api
```

**Frontend:**

```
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

```
# Backend colocated unit tests
npm run test:unit --workspace=apps/api -- --runInBand

# Deterministic Node.js unit tests (builds dist first)
npm run test:node --workspace=apps/api

# Combined HTTP + database auth tests (only with a confirmed isolated database)
npm run test:e2e --workspace=apps/api

# Backend build
npm run build --workspace=apps/api

# Frontend lint and build
npm run lint --workspace=apps/web
npm run build --workspace=apps/web
```

See the [backend testing guide](apps/api/test/README.md) for suite boundaries and prerequisites. The default API `npm test` preserves the previous Jest selection, including the relocated mocked health HTTP tests; `test:unit` selects only colocated unit tests. `test:http` runs both mocked HTTP suites. The auth runtime and integrity tests require the isolated local PostgreSQL database. Run the validation commands after source changes before merging; test counts change as coverage grows. The manual realtime delivery test below also requires a running API and a valid session. Backend tests do not verify browser authentication or dashboard interactions. Use the frontend checks and manual workflow below; production deployment remains outside this verification.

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

```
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

```
{"name":"Example Customer","email":"customer@example.com","password":"ExamplePassword123!"}
```

Login body:

```
{"email":"customer@example.com","password":"ExamplePassword123!"}
```

Use an allowed Origin header on browser-style writes and retain the issued cookies. Better Auth 1.7.30 returns a generic 200 response for duplicate sign-up with this policy to prevent email enumeration; no extra User or Account is created. Its built-in login response includes a token; the custom /users/me endpoint never exposes tokens or credential data. The obsolete /auth/register endpoint was removed.

### Session and account boundaries

Sessions expire 24 hours after creation with no automatic refresh or cookie cache. The `ai-support.session_token` cookie is HttpOnly, SameSite=Lax and Path=/; Secure is enabled for HTTPS and intentionally absent on HTTP localhost. Logout invalidates the database session immediately. Invalid, expired and revoked cookies cannot access protected routes.

The integration's global authentication guard protects routes by default. The application's `@Public()` decorator combines Better Auth's anonymous metadata with application public-route metadata to preserve public root and health routes. A session-create database hook rejects inactive or missing users. Global application guards then load the current database user, check roles and enforce business CSRF. Admins can create and list agents and disable an agent, revoking that agent's sessions.

Role and active are server-controlled on both public registration and profile updates. Auth CSRF and origin checks remain explicitly enabled, including under NODE\_ENV=test. The mounted `/api/auth/*` routes bypass Nest business guards, so the auth HTTP handler separately checks current account status and role for existing sessions. Logout remains available to disabled users and retains Better Auth's origin/CSRF checks. Direct server-side `auth.api.*` calls do not pass through this HTTP wrapper.

In-memory rate limiting suits one development process. Proxy deployment must establish trusted client-IP forwarding and a shared limiter before scaling. Auth/ORM error payload logging is disabled/redacted to keep credentials and session data out of logs; operational diagnostics should later use a structured redaction policy.

### Authorization and current-user context

Business requests execute in this order: Better Auth session authentication, `ActiveUserGuard`, `RolesGuard`, `CsrfGuard`, validation, then the controller/service.

*   `ROLES` and the `Role` union define CUSTOMER, AGENT and ADMIN. Prisma retains a String role field and PostgreSQL enforces its CHECK constraint. Unknown database roles fail closed.
*   `ActiveUserGuard` derives identity from the validated session and loads the current database profile. `@CurrentUser()` reuses that request context without a second profile query. It exposes only id, name, email, role and active.
*   Use the application's `@Roles(ROLES.AGENT, ROLES.ADMIN)` decorator to allow any listed role. Method metadata replaces controller metadata; an empty list denies everyone. ADMIN has no implicit bypass.
*   Protected endpoints without role restrictions accept any active authenticated application role. Effective public metadata combined with role restrictions returns 403.
*   Missing, invalid, expired or revoked sessions return 401. A valid session belonging to a disabled account returns 403. Deleted accounts normally have their sessions removed by database cascade.
*   Ticket and message services enforce ownership and assignment through `TicketAccessService`. Role checks alone do not complete object-level authorization.

### Business CSRF and CORS contract

`configureApplication` owns credentialed CORS for the explicit `BETTER_AUTH_URL` and `FRONTEND_URL` origins. The integration's automatic CORS configuration is disabled. Allowed headers include Content-Type, Authorization and X-CSRF-Protection; allowed methods include PATCH and OPTIONS.

For unsafe NestJS business requests:

*   Send an exact allowed `Origin` and `X-CSRF-Protection: 1`.
*   Missing, untrusted and literal `null` origins are rejected, even with the custom header. Postman/API clients must supply Origin too.
*   Requests carrying a body must use `Content-Type: application/json`; form, multipart and text bodies are rejected with 415. Bodyless requests, including DELETE, do not require a content type.
*   GET, HEAD and OPTIONS are exempt from the business CSRF guard. Keep GET/HEAD read-only. CORS handles preflight requests; untrusted origins receive no allow-origin header.

Better Auth's mounted endpoints use their own origin/CSRF handling and do not require the business custom header. Browser clients must send cookies with `credentials: 'include'`. The constant custom header is not a secret token; protection depends on strict origins/CORS and browser header restrictions. XSS or a compromised trusted origin can defeat this defense.

### Postman: registration, login and logout

Use `Content-Type: application/json` and `Origin: http://localhost:3000` on auth writes. Register through `POST http://localhost:3001/api/auth/sign-up/email` with the registration body above. A null token is expected because automatic sign-in is disabled. Public signup always assigns CUSTOMER, regardless of the user's name or email.

Then log in:

```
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

```
npm run admin:provision --workspace=apps/api -- <user-uuid> <registered-email>
```

This command changes the database. It only accepts the isolated local `ai_support_better_auth` target, rejects production and refuses to run when an ADMIN already exists. Promotion runs in a serializable transaction and deletes the promoted user's existing sessions; sign in again afterward. This is an initial local bootstrap tool, not staff account management.

### Build, run and test

From the repository root:

```
npm run build --workspace=apps/api
npm run start:prod --workspace=apps/api
```

Prisma generation and the reviewed migrations must already be current. The build includes only src and emits dist/main.js; CLI/schema-generation files are excluded from the runtime build. Development watch mode remains available through `npm run start:dev --workspace=apps/api`.

```
npm run test --workspace=apps/api -- --runInBand
npm run test:e2e --workspace=apps/api
npm run test:auth-config --workspace=apps/api
npm run test:db-integrity --workspace=apps/api
npm run lint:check --workspace=apps/api
npm run format:check --workspace=apps/api
```

The e2e script runs both existing Jest HTTP tests and the database-backed auth contract. Auth e2e accepts only local ai\_support\_better\_auth. It injects an interactive transaction client into the real AppModule, wraps nested auth transactions with savepoints, and unconditionally rolls back all synthetic records. Before/after table counts verify cleanup. The separate concurrency case uses real database connections, creates isolated fixtures, and deletes only those fixtures in a finally block. No migrations, resets, truncation or schema deletion run. The ordinary parsing probe exists only in tests. Synthetic forwarded IPs keep independent rate-limit cases separate; the rate-limit test deliberately reuses one IP. Security policy is not disabled for testing. Do not run this suite concurrently with application writers, since its count comparison assumes a stable database.

Authentication policy tests are in `apps/api/test/unit/auth-config.test.cjs`. Mocked HTTP access-policy tests are in `test/integration/http/access-policies.integration-spec.ts`. Real session/password/database tests are in `test/integration/auth/auth-runtime.test.cjs`, with setup and rollback helpers in `test/helpers/auth-runtime.cjs`. These use NestJS's existing `Test.createTestingModule()` utilities. No separate production testing module is needed.

Frontend email/password authentication is implemented. Production deployment, OAuth, MFA, email-verification delivery and password-reset delivery remain outside the current implementation.

## Frontend Customer Portal and Agent Workspace

The frontend runs at `http://localhost:3000` and calls the API at `http://localhost:3001`. Start both processes using the setup commands above. PostgreSQL and current migrations are required for normal ticket operations. Redis and the AI worker are needed to process AI jobs; they are separate from the ticket UI.

### Available routes

| Route | Purpose |
| --- | --- |
| `/` | Entry point with authentication/role-based navigation |
| `/register` | Public customer registration |
| `/login` | Email/password login |
| `/customer` | Own ticket list, search, filters, sorting and pagination |
| `/customer/tickets/new` | Validated ticket creation form |
| `/customer/tickets/:ticketId` | Customer ticket details and conversation |
| `/agent` | Staff ticket queue with assignment filtering and claim actions |
| `/agent/tickets/:ticketId` | Ticket details, conversation, claiming, management controls and assigned-agent AI Assistant |
| `/admin` | Protected administration placeholder; full admin UI is pending |

Public registration creates a customer account. Agents must be provisioned by an admin through `POST /users/agents`, then sign in with their own credentials. The backend remains responsible for role, ownership and assignment checks; frontend role guards control navigation and presentation.

The dashboard shell provides role-specific navigation, a collapsible sidebar and account actions. The shared browser API client sends session cookies with `credentials: "include"`, supplies the business CSRF header on writes, and converts failed responses into `ApiError`. TanStack Query manages current-user, ticket and paginated message data, user-specific query keys and mutation invalidation. React Query devtools are included through the query provider.

### Customer workflow

1.  Register a customer, then log in; registration does not automatically create a signed-in session.
2.  Open **My Tickets** and create a ticket using **New ticket**.
3.  Filter by search, status, priority or category, choose sorting, and navigate between pages.
4.  Open a ticket to view its details and conversation, load older messages, and send a message while the ticket is not closed. The backend limits customers to their own tickets.

### Agent workflow

1.  Sign in with an active agent account and open **Ticket Queue**.
2.  Filter by status, priority, category and assignment (`assigned` / `unassigned`), or search and sort the queue. Filters and pagination are reflected in the URL and sent to the backend.
3.  Claim an available unassigned ticket from the queue or ticket details. If another request claims it first, the UI reports the conflict and refreshes the relevant data.
4.  Open an assigned ticket to change its status or classification and inspect activity history. Tickets assigned to another agent are displayed with read-only access; management authorization is enforced by the API.

The AI Assistant is available on assigned-agent ticket detail pages. Full administrator management screens remain future work; admin access to backend AI endpoints does not yet provide a dedicated admin AI workspace.

### Realtime conversation workflow

Customer and agent ticket detail pages include a shared conversation component with message bubbles, author information, paginated history and a composer. Customers can send to their own non-closed tickets. Agents can send only when the ticket is assigned to them and is not closed; other accessible conversations are read-only. Backend ownership and assignment checks remain authoritative.

*   Messages load through REST in pages of 20. **Load Older Messages** fetches another cursor page; the conversation displays messages oldest first and removes duplicate IDs across loaded pages.
*   The composer trims the message, rejects empty text, limits input to 5,000 characters, and disables submission while sending. It clears the draft after success and displays request errors. Sending is not automatically retried.
*   The credentialed Socket.IO client connects to the API's `/support` namespace. The conversation joins its ticket room, checks the join acknowledgement, rejoins after reconnecting, and leaves the room during cleanup.
*   `message.created` invalidates message history and activity queries. `ticket.status.changed` invalidates the current user's ticket queries. The UI refreshes saved server data rather than treating socket payloads as permanent message history.
*   **Live updates connected** means both the socket and ticket-room subscription are ready. Otherwise, the conversation reports periodic refresh and polls message history every 15 seconds. Polling stops when live delivery is ready.

Use the existing `NEXT_PUBLIC_API_URL=http://localhost:3001` frontend setting and `FRONTEND_URL=http://localhost:3000` backend setting. The gateway currently accepts the explicit localhost frontend origin. Ordinary messaging and realtime delivery need the API and PostgreSQL; Redis is used by AI jobs, not by the current Socket.IO delivery path.

### Manual messaging verification

Start the API and frontend in separate terminals. Use separate browser profiles or a normal/private browser pair so the customer and agent retain different sessions.

1.  Sign in as the ticket owner in one browser and its assigned agent in the other. Open the same ticket in both.
2.  Wait for **Live updates connected**, then send a message from each side. Confirm each saved message appears on both sides without reloading and that sending does not create duplicate bubbles.
3.  With more than 20 messages, load older history and confirm the order and absence of duplicate messages.
4.  Temporarily block the socket connection while leaving HTTP available. Confirm the fallback indicator appears and new saved messages arrive through periodic refresh. Unblock it and confirm the room reconnects.
5.  Close the ticket and confirm the composer becomes read-only after ticket data refreshes. Check that an agent assigned elsewhere cannot send to the conversation.
6.  Navigate between tickets and sign out; verify the next session only sees conversations permitted by its own backend access checks.

The HTTP/Socket.IO delivery integration test below remains a separate backend check. It does not replace these browser checks or verify every reconnect/pagination interaction.

### Agent AI Assistant

Open `/agent/tickets/:ticketId` as the agent assigned to that ticket. The page displays three AI areas:

| Area | Available behavior |
| --- | --- |
| **Recent AI Jobs** | Latest 20 jobs, status badges, execution/attempt counts, error codes and eligible retry actions |
| **Triage suggestions** | Recommended category, priority and summary; accept, edit and approve, or reject a pending suggestion |
| **AI Reply Assistant** | Generate a draft, browse suggestion pages, review/edit/reject drafts, and explicitly send an approved reply |

The frontend AI feature lives in `apps/web/src/features/ai/`, with API calls, typed query keys, query/mutation hooks, Zod output schemas and review components. Invalid structured output is displayed as an error instead of an actionable recommendation. Original AI output remains visible alongside reviewed output where applicable.

AI panels are only rendered for the assigned agent in the current agent UI. Customers do not receive these panels. On closed tickets, generation, review, retry and send controls are disabled or hidden through the panels' management permissions. The API independently enforces access, state and concurrency checks.

Job lists poll every two seconds while a returned job is `QUEUED` or `RUNNING`; polling stops when no active jobs are present or the query errors. Observing successful jobs invalidates suggestion queries so results can appear without a full page reload. Reply generation is blocked while the returned recent-job list contains an active reply-draft job; the database also enforces the single-active-job rule.

To use it:

1. Start the API, frontend, Redis and AI worker using the setup sections below. Set `AI_PROCESSING_ENABLED=true` and configure the Gemini provider in the API environment. Provider credentials stay on the backend.
2. Create a customer ticket and claim or assign it to the agent. Ticket creation queues its triage job; wait for the worker to finish.
3. Review the triage recommendation. **Accept** applies its category and priority; **Edit** lets you approve a revised category, priority and summary; **Reject** leaves the recommendation unapplied. Reviewed suggestions are no longer pending.
4. Select **Generate Reply Draft** and wait for a successful job. Review the original draft, accept it or approve edited text, or reject it. Previous/Next controls browse reply suggestion history.
5. Use the send action on an approved draft to create a customer-visible message. Approval itself does not send. The UI shows the sent state and refreshes suggestions, conversation history and activity data. Backend idempotency prevents duplicate messages from repeated sends of the same suggestion.
6. For a failed job, use **Retry AI Job** when eligible. The UI shows remaining retries and the maximum execution limit. The backend enforces the 30-second cooldown; an early retry displays the returned error. An active reply job blocks retrying another reply job.

### Manual AI Assistant verification

Use a synthetic ticket assigned to your agent and a separate customer browser session:

- Confirm active job status refreshes, completed suggestions appear, and failures show an error code.
- Accept a triage suggestion and verify ticket classification changes. Use fresh pending suggestions to check edit and reject paths, validation and already-reviewed conflicts.
- Generate and approve a reply, verifying that approval does not create a message. Explicitly send it and confirm the customer conversation receives the reply and the card shows its sent state.
- Confirm pending/rejected drafts cannot be sent and an already-sent suggestion cannot create a second message.
- Check retry cooldown and execution-limit errors, generation blocking during an active job, and read-only behavior after ticket closure or reassignment.

Run frontend lint and build checks below after changes. The backend review integration tests in the AI section verify HTTP/concurrency/realtime contracts; they do not replace these browser checks and require their own pending-suggestion fixtures. Manual review and send actions change real development data without rollback.

### Frontend verification

From the repository root:

```
npm run lint --workspace=apps/web
npm run build --workspace=apps/web
```

For a standalone TypeScript check, run from `apps/web`:

```
npx tsc --noEmit
```

Manually verify customer registration/login/logout, role-based redirects, ticket creation and details, filter persistence after refresh, pagination, agent claiming, status/classification changes, and error/loading/empty states. Use two agent sessions to check concurrent claiming. These manual workflows are not covered by the backend Jest unit suite.

If browser requests fail, confirm `NEXT_PUBLIC_API_URL`, keep the frontend on the backend's configured `FRONTEND_URL`, and use `localhost` consistently for login and API requests. The session cookie is HttpOnly; browser code should send it through credentialed requests rather than reading or storing its value.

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

```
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

```
$env:SUPPORT_TEST_TICKET_ID = (Read-Host "Existing test ticket UUID").Trim()
$cookieValue = (Read-Host "Session cookie value without the cookie name").Trim()
$env:SUPPORT_TEST_COOKIE = "ai-support.session_token=$cookieValue"

try {
    node --test .\test\manual\realtime-delivery.integration.cjs
} finally {
    Remove-Item Env:SUPPORT_TEST_COOKIE -ErrorAction SilentlyContinue
    Remove-Item Env:SUPPORT_TEST_TICKET_ID -ErrorAction SilentlyContinue
    Remove-Variable cookieValue
}
```

Use an existing ticket that is not closed and a session belonging to its owner, assigned agent, or an admin. Copy the complete signed cookie value from the login response without decoding it. This test writes a real message and activity record; it does not roll them back. Use a development test ticket. `SUPPORT_TEST_COOKIE` and `SUPPORT_TEST_TICKET_ID` are test-process inputs, not required application environment variables.

From the repository root, the test path is `apps/api/test/manual/realtime-delivery.integration.cjs`; inside `apps/api`, use `./test/manual/realtime-delivery.integration.cjs`. Likewise, run `npm run start:dev` inside `apps/api`, or `npm run start:dev --workspace=apps/api` from the root.

If the test fails:

*   `Test ticket ID required`: set the variables in the same terminal before running the test.
*   `websocket error` with `ECONNREFUSED`: start the API and check its startup output and port.
*   `Authentication required`: use a valid session cookie including the cookie name.
*   HTTP 403 when creating a ticket: sign in as a customer; agents/admins cannot create customer tickets.
*   Delivery timeout: check API event-handler logs and restart the API after gateway changes.

## AI Jobs and Human Review

Ticket creation writes a `TRIAGE` job in the same database transaction as the ticket. The HTTP process does not call Gemini. A separate worker dispatches queued database jobs to BullMQ, generates structured output, validates it with Zod, and persists the suggestion. `TRIAGE` recommends category, priority and a summary; `REPLY_DRAFT` generates a suggested reply using conversation context.

### Start Redis and the AI worker

Configure these values in `apps/api/.env`, using `.env.example` as the template:

```
REDIS_URL=redis://127.0.0.1:6379
AI_PROCESSING_ENABLED=true
AI_PROVIDER=gemini
AI_MODEL=<model-available-to-your-Gemini-account>
GEMINI_API_KEY=<your-api-key>
```

Keep credentials out of version control. The worker exits with `AI processing is disabled` unless `AI_PROCESSING_ENABLED` is exactly `true`. When disabled, ticket creation still records queued triage jobs for later processing.

If Redis is not already running, one local Docker option is:

```
docker run -d --name ai-support-redis -p 127.0.0.1:6379:6379 redis:7-alpine
docker exec ai-support-redis redis-cli ping
```

Wait for `PONG`. On subsequent runs, use `docker start ai-support-redis` instead of creating the container again.

After applying reviewed migrations and generating Prisma Client, build and start the worker from `apps/api` in a separate terminal:

```
npm run build
npm run start:worker
```

Keep the API running separately with `npm run start:dev`. The worker executes compiled files in `dist`, so rebuild and restart it after worker or provider changes. It polls for queued jobs, recovers stale running work, and closes worker, Redis and Nest resources on shutdown.

### Staff AI endpoints

These endpoints require an active assigned agent or an admin. Customers cannot read or review AI suggestions. POST requests use the same session cookie, Origin and CSRF headers as other business writes.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/tickets/:ticketId/ai-jobs` | Paginated ticket jobs |
| GET | `/ai-jobs/:jobId` | Job status, attempts, execution, error code and suggestion reference |
| POST | `/tickets/:ticketId/ai-jobs/reply-draft` | Request a reply draft; returns 202 |
| POST | `/ai-jobs/:jobId/retry` | Requeue an eligible failed job; returns 202 |
| GET | `/tickets/:ticketId/ai-suggestions?type=TRIAGE` | Paginated triage suggestions; use `REPLY_DRAFT` for replies |
| POST | `/ai-suggestions/:suggestionId/accept` | Accept the original recommendation; returns 200 |
| POST | `/ai-suggestions/:suggestionId/edit-triage` | Review edited category, priority and summary; returns 200 |
| POST | `/ai-suggestions/:suggestionId/edit-reply-draft` | Review an edited draft; returns 200 |
| POST | `/ai-suggestions/:suggestionId/reject` | Reject a pending suggestion; returns 200 |
| POST | `/ai-suggestions/:suggestionId/send` | Send an approved reply; returns 200 |

Edited triage payload:

```
{
  "category": "ACCOUNT",
  "priority": "NORMAL",
  "summary": "The customer needs help accessing their account."
}
```

Edited reply payload:

```
{
  "draft": "Thank you for contacting support. We will help you recover access."
}
```

Triage acceptance or editing updates the ticket's classification and records the review in the activity log. The original AI result is preserved. Accepting or editing a reply only approves it; sending is a separate explicit action. Pending or rejected replies cannot be sent. A unique message-to-suggestion link prevents repeated send requests from creating duplicate messages. Saved replies use the existing message history and realtime delivery flow.

Only one reply-draft job may be queued or running per ticket. Wait for it to finish before requesting another. Failed jobs can be manually retried after a 30-second cooldown, up to three executions. Each execution allows up to three processing attempts, with exponential backoff for retryable failures. Closed tickets reject new draft requests and manual retries. Provider errors such as `PROVIDER_UNAVAILABLE` can reflect connectivity or provider availability; check worker logs and configuration before retrying.

### AI integration tests

Run the normal merge checks from the repository root:

```
npm run test --workspace=apps/api -- --runInBand
npm run lint:check --workspace=apps/api
npm run format:check --workspace=apps/api
npm run build --workspace=apps/api
```

The latest unit-test verification passed 12 suites and 22 tests. Manual AI integration tests are separate from Jest and require their own fixtures:

| Test file in `apps/api/test` | Requirements |
| --- | --- |
| `ai-worker.integration.cjs` | Current build, local isolated PostgreSQL database, synthetic ticket UUID, dedicated Redis at `redis://127.0.0.1:6380`; uses a mock generator for retry, permanent failure, exhaustion and stale-result cases |
| `ai-triage-review.integration.cjs` | Running API, open ticket assigned to the test agent, one pending triage suggestion, agent and customer session cookies |
| `ai-reply-review.integration.cjs` | Running API with realtime gateway, open ticket assigned to the test agent, two pending reply drafts, agent cookie and the ticket owner's customer cookie |

For the worker test, start a dedicated test Redis instance, verify `PONG`, then run from `apps/api`:

```
docker run -d --name ai-support-redis-test -p 127.0.0.1:6380:6379 redis:7-alpine
docker exec ai-support-redis-test redis-cli ping
npm run build
$env:SUPPORT_TEST_TICKET_ID = (Read-Host "Synthetic ticket UUID").Trim()
$env:REDIS_URL = 'redis://127.0.0.1:6380'
try {
    node --test .\test\integration\ai\ai-worker.integration.cjs
} finally {
    Remove-Item Env:SUPPORT_TEST_TICKET_ID -ErrorAction SilentlyContinue
    Remove-Item Env:REDIS_URL -ErrorAction SilentlyContinue
    docker stop ai-support-redis-test
}
```

For later runs, start the existing test container with `docker start ai-support-redis-test`. Run this test without other workers consuming the test Redis queue. The test deletes its database fixtures and retained queue jobs; it uses an existing ticket without deleting it.

To prepare review fixtures, let the AI worker complete the required jobs successfully and leave the suggestions `PENDING`. For the reply test, request and finish two draft jobs sequentially. Sign in separately as the assigned agent and ticket-owning customer, then run from `apps/api`:

```
function Get-TestCookie {
    param([string]$Prompt)
    $token = [Net.NetworkCredential]::new(
        "",
        (Read-Host $Prompt -AsSecureString)
    ).Password.Trim()
    return "ai-support.session_token=$token"
}

$env:SUPPORT_TEST_TICKET_ID = (Read-Host "Synthetic ticket UUID").Trim()
$env:SUPPORT_TEST_COOKIE = Get-TestCookie 'Agent session token value'
$env:SUPPORT_TEST_CUSTOMER_COOKIE = Get-TestCookie 'Customer session token value'
try {
    node --test .\test\manual\ai-triage-review.integration.cjs
    # Alternatively, with two pending reply drafts:
    # node --test .\test\manual\ai-reply-review.integration.cjs
} finally {
    Remove-Item Env:SUPPORT_TEST_TICKET_ID -ErrorAction SilentlyContinue
    Remove-Item Env:SUPPORT_TEST_COOKIE -ErrorAction SilentlyContinue
    Remove-Item Env:SUPPORT_TEST_CUSTOMER_COOKIE -ErrorAction SilentlyContinue
}
```

Paste only the complete signed cookie value at these prompts; the helper adds its name. Review tests change real suggestions, ticket classifications, messages and activity records without rollback. Use synthetic data. Rerunning requires fresh pending suggestions. A failed generation job has no suggestion until a later successful execution.

## AI Evaluation

The repository includes a reproducible evaluation pipeline with versioned synthetic development and holdout datasets, shared schema validation, dataset hashes, and preserved raw reports.

- Triage accuracy, confusion matrices, and per-class precision, recall, and F1-score.
- Reply quality assessment using five scored criteria and critical safety overrides.
- Offline safety tests and adversarial output reviews labeled `LLM_AS_JUDGE`, not human evaluation.
- Evidence-based prompt regression comparisons and separate holdout validation.
- Generation failure rates, P50/P95 latency, token usage coverage, and estimated cost rather than actual billing.

The datasets are synthetic and are not independently human-validated. Existing evidence includes rejected V2 prompt promotion recommendations, missing historical reply baselines, and pending holdout judge reviews; it does not establish production-grade reliability.

See the [AI Evaluation Report](docs/ai-evaluation.md) for actual results, acceptance outcomes, and remaining gaps, and the [Evaluation Runbook](apps/api/evaluation/README.md) for commands and report formats.

## Development Roadmap

| Phase | Deliverable | Status |
| --- | --- | --- |
| 1 | Application foundation and backend authentication | Implemented; merge checks required |
| 2 | Core support workflow | Backend implemented; customer portal and agent ticket workspace implemented; frontend realtime conversations and agent AI review implemented; full admin screens pending |
| 3 | AI integration and background processing | Backend generation and queue processing plus agent AI Assistant review, sending and retry UI implemented |
| 4 | Testing, security, and engineering quality | Backend automated checks implemented; broader coverage and delivery checks ongoing |
| 5 | Deployment and portfolio showcase | Planned |

## Scope and Limitations

This is a single-organization portfolio MVP, not a production-ready SaaS platform. Multi-tenancy, billing, external messaging integrations, knowledge-base RAG, and autonomous AI agents are outside the initial scope. Use synthetic customer data during development and demonstrations.

## Author

[Amiru Horadagoda](https://github.com/AmiruHoradagoda)
