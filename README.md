# AI-Powered Customer Support Platform

A full-stack support ticketing system that combines real-time communication, asynchronous AI processing, and human-in-the-loop review to help support teams manage customer inquiries more efficiently.

**Next.js · NestJS · TypeScript · PostgreSQL · Redis · Gemini · Docker**

**Project status:** Core MVP implemented; final containerized integration and cloud deployment verification are in progress.

<!-- Add a real Agent Workspace screenshot here when available:
![Agent workspace showing ticket conversation and AI assistance](docs/screenshots/agent-workspace.png)
Add a live demo or video link only after it is available and verified.
-->

## Problem & Solution

Support agents spend time reading inquiries, classifying issues, prioritizing tickets, and drafting responses. This platform centralizes those workflows and uses AI to suggest ticket classifications, summaries, priorities, and context-aware replies. Agents retain control of every customer-facing AI decision.

## Key Features

| Role | Capabilities |
| --- | --- |
| **Customer** | Create and track tickets, filter personal ticket history, and exchange real-time messages with agents. |
| **Support Agent** | Browse and claim tickets, manage status and classification, review AI triage recommendations, approve reply drafts, and inspect activity history. |
| **Administrator** | Provision or deactivate agents, view the ticket queue, assign and reassign tickets, and manage access. |

## System Architecture

```mermaid
flowchart TD
    U[Customer / Agent / Admin] --> F[Next.js Frontend]
    F <-->|REST API and Socket.IO| A[NestJS API]
    A -->|Tickets, conversations and AI jobs| P[(PostgreSQL)]
    P -->|Poll queued jobs| D[AI Job Dispatcher]
    D -->|Enqueue| R[(Redis / BullMQ)]
    R --> W[AI Worker]
    W <-->|Structured generation| G[Gemini API]
    W -->|Persist suggestions and job state| P
```

The API and AI worker run as separate processes within the same backend codebase. PostgreSQL stores authoritative business and job state; Redis and BullMQ coordinate background execution. This keeps model latency and temporary provider failures out of the synchronous ticket-creation path.

## Applied AI Engineering

1. **AI triage:** Creating a ticket queues a job that generates a summary, category, and priority.
2. **Context-aware replies:** An assigned agent can request a reply draft based on the ticket and relevant conversation history.
3. **Structured outputs:** Gemini responses are validated against Zod schemas before they are saved.
4. **Human-in-the-loop:** Agents accept, edit, or reject recommendations. Approving a reply does not send it; sending requires an explicit action.
5. **Safety controls:** Input redaction, context limits, and output validation reduce exposure of sensitive information and invalid suggestions.

The model assists support staff rather than autonomously resolving tickets, issuing refunds, or performing external business actions.

## Engineering Highlights

| Challenge | Implementation |
| --- | --- |
| Long-running AI requests | Separate BullMQ worker with durable PostgreSQL job records. |
| Transient provider failures | Bounded retries, backoff, request timeouts, and stale-job recovery. |
| Concurrent ticket assignment | Atomic conditional updates prevent two agents from claiming the same ticket. |
| Duplicate requests and delivery | Database uniqueness constraints, execution checks, and idempotent approved-reply sending. |
| Access control | Better Auth database-backed sessions, Argon2id password hashing, RBAC, ownership and assignment checks, and CSRF protection. |
| Real-time messaging | Socket.IO ticket rooms with authenticated access checks and persisted messages; polling fallback when live delivery is unavailable. |
| Data integrity | Prisma transactions, foreign keys, and activity logs for important ticket and review actions. |
| Operational readiness | Health/readiness endpoints, multi-stage container builds, and a separate migration task for the local Docker stack. Final deployment verification is ongoing. |

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Material UI, TanStack Query, Zustand, React Hook Form |
| Backend | NestJS, TypeScript, REST APIs, Socket.IO |
| Persistence & authentication | PostgreSQL, Prisma, Better Auth, Argon2id |
| Background processing & AI | Redis, BullMQ, Gemini API, Zod |
| Testing & delivery | Jest, Supertest, Node.js Test Runner, Docker, Docker Compose |

## Testing & AI Evaluation

- **Backend testing:** 14 Jest suites passed in a local run. The testing branch contains 63 Jest test cases, including basic dependency-wiring checks and business-logic tests.
- **Integration coverage:** HTTP authorization, database integrity, session lifecycle, concurrent ticket claiming, AI review, and real-time delivery have dedicated test suites or workflow checks. Four worker retry/recovery scenarios passed in an earlier isolated run. Full regression verification is still pending.
- **AI evaluation:** 50 synthetic development and holdout scenarios cover triage, reply quality, and adversarial safety. On the 12-case triage holdout, category and priority accuracy were each 10/12 (83.3%), and joint accuracy was 9/12 (75.0%).
- **Quality gates:** Prompt regression experiments, generation-failure rates, latency, token usage, estimated costs, and LLM-as-judge reviews are recorded. The candidate prompt promotion was rejected on saved regression evidence; the evaluation is not human-validated or a production reliability guarantee.

[AI evaluation evidence](docs/ai-evaluation.md) · [Evaluation runbook](apps/api/evaluation/README.md) · [Testing branch](https://github.com/AmiruHoradagoda/ai-support-platform/tree/test/platform-validation)

## Run Locally

**Prerequisites:** Node.js 24, npm, PostgreSQL, and Git. Redis and a Gemini API key are required to process AI jobs.

```bash
git clone https://github.com/AmiruHoradagoda/ai-support-platform.git
cd ai-support-platform
npm ci
```

Create fresh, isolated PostgreSQL databases named `ai_support_better_auth` and `ai_support_ba_shadow`. Configure `apps/api/.env` using [the example](apps/api/.env.example). Set `API_BASE_URL=http://localhost:3001` and `NEXT_PUBLIC_API_URL=http://localhost:3001` in `apps/web/.env.local`. Generate your own authentication secret; never commit credentials.

> The migration history contains a destructive historical authentication migration. Review pending SQL and use only the isolated development databases, never an existing database containing important data.

```bash
npm run db:migrate --workspace=apps/api
cd apps/api
npx prisma generate
cd ../..
```

Start the API and frontend in separate terminals:

```bash
npm run start:dev --workspace=apps/api
npm run dev --workspace=apps/web
```

To enable AI processing, start Redis, configure the Gemini credentials and set `AI_PROCESSING_ENABLED=true` in the backend environment. Build and start the worker in a separate terminal.

```bash
npm run build --workspace=apps/api
npm run start:worker --workspace=apps/api
```

| Service | URL |
| --- | --- |
| Web application | http://localhost:3000 |
| API liveness | http://localhost:3001/health |
| Database readiness | http://localhost:3001/health/ready |

## Scope & Limitations

This is a single-organization portfolio MVP using synthetic demonstration data. Knowledge-base RAG, multi-tenancy, billing, external tool execution, and autonomous agents are outside the current scope. AI output requires agent review; independent human evaluation, full deployment validation, and production monitoring remain future work.

## Author

**Amiru Horadagoda** — [GitHub](https://github.com/AmiruHoradagoda) · [Portfolio](https://amiruhoradagoda.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/amiru-horadagoda-42642614b)
