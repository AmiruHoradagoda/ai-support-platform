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
| Authentication (planned) | JWT, HttpOnly cookies, RBAC |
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

- Node.js 22.12+ (Node.js 24 LTS recommended)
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

Using pgAdmin or `psql`, connect as a PostgreSQL administrator and create a dedicated development user and two databases. Replace the example password with your own. Skip creation of resources that already exist.

```sql
CREATE USER support_user WITH PASSWORD 'replace_with_local_password';
CREATE DATABASE ai_support OWNER support_user;
CREATE DATABASE ai_support_shadow OWNER support_user;
```

The shadow database is used by Prisma Migrate during development. It must be separate from the application database because migration commands may reset it.

### 3. Configure Environment Variables

Create `apps/api/.env`:

```env
PORT=3001
DATABASE_URL="postgresql://support_user:YOUR_PASSWORD@localhost:5432/ai_support?schema=public"
SHADOW_DATABASE_URL="postgresql://support_user:YOUR_PASSWORD@localhost:5432/ai_support_shadow?schema=public"
```

Create `apps/web/.env.local`:

```env
API_BASE_URL=http://localhost:3001
```

Replace `YOUR_PASSWORD` with your actual local database password (URL-encode reserved characters if necessary). Never commit real credentials or `.env` files. Use `.env.example` files to document configuration.

### 4. Apply Database Migrations

Run from the repository root:

```bash
cd apps/api
npx prisma migrate dev
npx prisma generate
cd ../..
```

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
| `npx prisma migrate dev --name <name>` | Create and apply a development migration |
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
