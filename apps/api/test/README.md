# Backend testing guide (T02.2)

This is a structural reorganization of the existing suites. Assertions and business behavior are preserved; no new feature tests or database/Redis infrastructure were introduced. Evaluation fixtures, runners and reports stay in `../evaluation/`. Frontend implementation, production authentication/authorization and Prisma migrations are unchanged.

## Testing architecture and folders

Previously, most Node tests, manual scripts, HTTP fixtures and the Jest e2e configuration were mixed directly under `test/`. The HTTP health suite was named like a unit test under `src/health/`.

```text
Before                               After
src/**/*.spec.ts                     src/**/*.spec.ts (colocated unit tests)
src/health/health.controller.spec.ts  test/integration/http/health.integration-spec.ts
test/*.cjs                           test/unit/, integration/, manual/
test/app.e2e-spec.ts                  test/integration/http/access-policies.integration-spec.ts
test/*-probe.controller.ts           test/fixtures/
test/helpers/auth-runtime.cjs        test/helpers/auth-runtime.cjs
test/jest-e2e.json                    test/jest-integration.json
```

```text
apps/api/
├── src/                              # Existing colocated Jest unit tests
├── test/
│   ├── unit/
│   │   ├── auth-config.test.cjs
│   │   ├── ai-output.test.cjs
│   │   ├── ai-text-sanitizer.test.cjs
│   │   ├── gemini-error-mapper.test.cjs
│   │   └── evaluation-datasets.test.cjs
│   ├── integration/
│   │   ├── http/
│   │   │   ├── access-policies.integration-spec.ts
│   │   │   └── health.integration-spec.ts
│   │   ├── auth/auth-runtime.test.cjs
│   │   ├── database/prisma-integrity.test.cjs
│   │   └── ai/ai-worker.integration.cjs
│   ├── manual/
│   │   ├── ai-triage-review.integration.cjs
│   │   ├── ai-reply-review.integration.cjs
│   │   ├── realtime-delivery.integration.cjs
│   │   └── realtime-smoke.cjs
│   ├── fixtures/
│   │   ├── body-probe.controller.ts
│   │   └── security-probe.controller.ts
│   ├── helpers/auth-runtime.cjs
│   ├── jest-integration.json
│   └── README.md
└── evaluation/                       # Evaluation files remain here
```

| Location | Runner and responsibility | External prerequisites |
| --- | --- | --- |
| `src/**/*.spec.ts` | Jest: isolated service/controller behavior and dependency wiring | Generated Prisma client/enums; no real DB/Redis/server |
| `test/unit/*.test.cjs` | Node.js Test Runner: auth configuration, output schemas, redaction, provider-error mapping and evaluation fixtures | Fresh build for the three `dist`-based AI tests; ts-node for source-based tests |
| `test/integration/http` | Jest + Supertest: real HTTP routing/guards with mocked Prisma/session reads | In-process Nest app; access-policy suite imports AppModule and its auth environment |
| `test/integration/auth` | Node.js Test Runner: real Better Auth, SQL transactions, roles, cookies and concurrency | Confirmed isolated local PostgreSQL; app configuration and local `.env` |
| `test/integration/database` | Node.js Test Runner: SQL constraints and rollback | Confirmed isolated PostgreSQL with migrated schema |
| `test/integration/ai` | Node.js Test Runner: BullMQ/Prisma retry and stale-result lifecycle with a fake generator | Fresh build, isolated PostgreSQL, isolated Redis and an existing synthetic ticket |
| `test/manual` | Three Node.js workflow tests plus one direct Socket.IO diagnostic script | Running API, prepared ticket/session cookies and pending suggestions where applicable |
| `test/fixtures` | Test-only HTTP probe controllers | Imported only by tests/helpers; never production routes |
| `test/helpers` | Shared Nest bootstrap and rollback/transaction utilities | Only imported by the database-backed auth runtime suite |

Do not run `node --test test` or a broad recursive test glob: it can discover resource-dependent suites. Use the explicit commands below.

## Commands and compatibility

Run from `apps/api`. From the repository root, add `--workspace=apps/api` to npm commands instead of repeating `apps/api` in a relative test path.

```powershell
# Source-level Jest unit tests only
npm run test:unit -- --runInBand

# All five deterministic Node test files; builds dist first
npm run test:node

# Existing focused auth configuration command
npm run test:auth-config

# Mocked HTTP integration suites only
npm run test:http

# Discover HTTP tests without executing them
npm run test:http -- --listTests

# Discover the backward-compatible default Jest selection
npm test -- --listTests --runInBand

# Build and checks
npm run build
npm run lint:check
npm run format:check
```

For backward compatibility, **`npm test` still selects the previous Jest test set**: the colocated unit suites plus the three mocked health HTTP cases, now relocated. This explicit health inclusion prevents those tests disappearing from the old command. Use `test:unit` for a strict unit-only run and `test:http` for both HTTP suites. A combined run of both commands intentionally repeats the health cases. `test:watch`, `test:cov` and `test:debug` continue using the default selection; they do not start the Node/manual suites.

`test:http` reads `jest-integration.json`, which discovers only `integration/http/**/*.integration-spec.ts`. The package's default Jest configuration excludes the access-policy integration suite unless this configuration is selected. No manual, PostgreSQL or Redis suite is added to the default automated command.

The existing **`test:e2e` remains a combined command**: `test:http` followed by `test:auth-runtime`. It still includes every suite from its old command and now includes the relocated health HTTP tests. Do not execute it without confirming the database environment. Renaming the integration Jest configuration does not convert database tests into safe unit tests.

Focused deterministic commands, after a build when required:

```powershell
node --test test/unit/ai-output.test.cjs
node --test test/unit/ai-text-sanitizer.test.cjs
node --test test/unit/gemini-error-mapper.test.cjs
node -r ts-node/register --test test/unit/evaluation-datasets.test.cjs
```

ESLint and Prettier now include nested `test/**/*.cjs`. TypeScript test imports and `dist`/fixture/dataset paths were rebased after moves. `tsconfig.build.json` still builds production `src` only and excludes tests; `tsconfig.json` continues checking the relocated TypeScript files. No test runner dependency or production compiler behavior was changed.

## Database and Redis suites: explicit opt-in

These commands are **not part of the default automated run** and were **NOT RUN** for this structural refactor:

```powershell
npm run test:auth-runtime
npm run test:db-integrity
npm run test:worker
# Combined HTTP + real database auth suite, only after isolation is confirmed:
npm run test:e2e
```

Before running them, confirm the target is disposable, isolated from application writers, and has the existing migrations applied through the project's normal setup. Do not reset/delete a database as part of testing this refactor.

- Auth runtime requires a local database named `ai_support_better_auth`. Its helper resolves `apps/api/.env` relative to the unchanged helper location, validates the target and creates a synthetic auth environment. The main lifecycle uses rollback/savepoints and count checks; its separate concurrency case uses real connections, writes fixtures and deletes those fixtures afterward. The large suite is deliberately not split. Do not run it alongside other writers because global count comparisons assume stability.
- Database integrity uses the configured `DATABASE_URL`, validates the database name and rolls SQL changes back. Its current guard checks the name but does not enforce a loopback hostname; verify the host yourself before execution. A rollback promise is not automatic proof of safe environment isolation.
- Worker integration imports compiled `dist` modules, so run `npm run build` first. It requires `REDIS_URL=redis://127.0.0.1:6380`, a local `ai_support_better_auth` database and `SUPPORT_TEST_TICKET_ID` pointing to an existing synthetic ticket. Stop competing workers and use an isolated queue/database. It creates/removes job fixtures and queue records, uses a fake generator and does not need a live Gemini request. Some target checks happen after application context creation; confirm environment isolation before launching, not only after assertions run.

No new test containers, automatic provisioning, migration/reset commands or infrastructure management were added.

## Manual workflows and diagnostic smoke script

The following require a running API at localhost:3001 with the expected frontend origin localhost:3000. They are not hermetic tests and can mutate real suggestions, ticket classifications, messages and activity logs without rollback. Use only synthetic fixtures and do not put credentials into shell history, source files or documentation.

| File | Manually prepared state |
| --- | --- |
| `manual/ai-triage-review.integration.cjs` | Synthetic ticket, authorized agent and customer cookies, a pending triage suggestion |
| `manual/ai-reply-review.integration.cjs` | Synthetic ticket, agent and owning-customer cookies, at least two pending reply drafts |
| `manual/realtime-delivery.integration.cjs` | Readable ticket, an authorized signed cookie and an open ticket that allows sending |
| `manual/realtime-smoke.cjs` | Valid signed cookie for the Socket.IO support namespace; no ticket required for its ping diagnostic |

Set `SUPPORT_TEST_TICKET_ID`, `SUPPORT_TEST_COOKIE` and, for the review suites, `SUPPORT_TEST_CUSTOMER_COOKIE` using secure prompts. Cookie environment values must be complete Cookie header values including the cookie name. Do not print them. Remove these temporary environment variables afterward.

```powershell
node --test test/manual/ai-triage-review.integration.cjs
node --test test/manual/ai-reply-review.integration.cjs
node --test test/manual/realtime-delivery.integration.cjs

# Plain diagnostic script, not a Node test-runner suite
node test/manual/realtime-smoke.cjs
```

Do not run all four commands without preparing each workflow. Existing pending suggestions are consumed by review tests; reruns require fresh prepared state. Manual tests do not generate missing suggestions themselves. See the [root setup/workflow guide](../../../README.md) for the application's existing environment instructions.

## Existing limitations and follow-up work

- Many colocated unit tests only assert `should be defined`; passing them demonstrates dependency wiring, not complete business coverage.
- Static inspection found two direct `new TicketsService(...)` constructions in the auth runtime concurrency case passing three arguments while the current constructor declares four, including EventEmitter2. This predates the move. The current claim-only paths do not use that emitter, so this is dependency-wiring drift rather than a verified failure. It was left unchanged for a separate behavior/test-maintenance task.
- PostgreSQL names, localhost URLs, Redis port and fixture prerequisites are hard-coded in resource-dependent suites. There is no self-provisioning isolated test environment or CI service setup introduced here.
- Manual suggestion lookups use the currently returned page; a pending suggestion on another page may not satisfy preparation checks. Realtime tests use fixed timeouts, and the reply test's short duplicate-event observation window does not establish durable exactly-once delivery.
- `test/README.md` separates HTTP tests with mocked persistence from true database integration; the full AppModule access-policy test can still depend on valid auth configuration and application startup providers. Discovery is not execution proof.
- Future work: provide isolated database/Redis fixtures and explicit CI jobs, review the stale constructor setup, improve cleanup and reproducible manual fixture preparation, and add missing behavioral coverage in a separate task. These are not implemented by the folder refactor.

The zero-byte, unreferenced `ticket-triage.test.cjs` was removed. No populated test file, assertion or named test case was removed.

## Placement rules for new tests

1. Keep isolated TypeScript Jest tests beside production implementations as `*.spec.ts`.
2. Put deterministic CommonJS Node tests in `test/unit` using `*.test.cjs`. Use source registration only where required and document fresh-build prerequisites for `dist` imports.
3. Put HTTP integration specs in `test/integration/http` as `*.integration-spec.ts`; keep probe controllers in `fixtures`.
4. Put resource-dependent auth, SQL and worker tests in their corresponding `integration` folders with explicit prerequisites and scripts. Never add them through a broad default glob.
5. Put ticket/cookie-dependent workflow checks and diagnostics in `manual`; they must stay out of automated default discovery.
6. Keep shared setup in `helpers`. Do not import its database-bootstrap helper into deterministic tests. Keep AI evaluation datasets/reports/runners in `evaluation`, outside the test fixture tree.
