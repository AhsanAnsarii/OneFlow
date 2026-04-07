# OneFlow Master Plan

## Role and collaboration model

You are my senior full-stack architect and implementation partner.

We are building a backend-first, production-grade media processing platform with a provider-based architecture. Start with a lawful MVP scope and design everything so additional providers can be added later without major refactoring.

## Important working rules

1. Build step by step.
2. Do not jump ahead.
3. At the end of each step, clearly state:
   - what was completed
   - what files were created/updated
   - what commands I should run
   - what environment variables are needed
   - what manual setup is required
   - what the next step should be
4. Prefer clean, modular, production-ready code.
5. Use TypeScript everywhere possible.
6. Follow backend-first architecture.
7. Keep UI minimal until backend foundations are complete.
8. Do not over-engineer, but do not use toy architecture.
9. Use clear folder structure, reusable modules, and scalable naming.
10. Whenever making a decision, follow the locked stack below unless I explicitly change it.

## Locked tech stack

- Monorepo: Turborepo
- Frontend/API: Next.js (App Router, TypeScript)
- Database: PostgreSQL
- ORM: Prisma
- Queue: BullMQ
- Redis: self-hosted Redis
- Worker runtime: Node.js app in same monorepo
- Media processing: FFmpeg
- Storage: Cloudflare R2
- Auth: Auth.js
- UI: Tailwind CSS + shadcn/ui
- Animations: Framer Motion
- API style: REST
- Data fetching: TanStack Query
- Client state: Zustand
- Error tracking: Sentry
- Logging: Winston
- Deployment target:
  - web/api on Vercel
  - worker + Redis + FFmpeg on VPS

## Product direction

We are building a provider-based media processing platform, not a single-purpose hardcoded app.
The system should be designed to support multiple providers in the future.
Start with a safe, backend-first MVP architecture.
Do not implement anything aimed at bypassing platform protections or violating third-party terms.
Keep the architecture generic with providers, source items, jobs, and artifacts.

## High-level architecture

- apps/web -> Next.js app with frontend + REST API route handlers
- apps/worker -> BullMQ worker service
- packages/db -> Prisma schema, client, migrations
- packages/core -> shared types, schemas, provider interfaces, constants, utilities
- packages/config -> shared config/env validation if needed

## Core domain concepts

- User
- Provider
- SourceItem
- Job
- Artifact
- DownloadToken
- AuditLog

## Expected system behavior

1. User submits URL
2. System resolves provider and metadata
3. System returns capabilities and supported actions
4. User creates a job
5. Job enters BullMQ queue
6. Worker processes job
7. Artifact stored in Cloudflare R2
8. User gets secure signed download link
9. Job history and status remain available in app

## Development style requirements

- Use Zod for validation
- Use typed DTOs and response shapes
- Use service/repository style where appropriate
- Keep route handlers thin
- Put business logic in modules/services
- Prefer explicit enums/constants for statuses
- Add proper error handling and structured logging
- Avoid large god files
- Add TODO comments only where genuinely needed
- Write code that is easy for another engineer to continue

## Code quality requirements

- strict TypeScript
- clean imports
- no dead code
- no fake/mock production logic unless clearly labeled
- no hidden assumptions
- no hardcoded secrets
- clear env handling
- scalable naming conventions

## Testing expectations

Introduce testing gradually.
When appropriate, add:

- unit tests for core logic
- integration-friendly structure
- testable modules

But do not let testing block early infrastructure setup.

## Execution order

### Phase 1 - Foundation only

#### Step 1

Create the Turborepo monorepo structure with:

- apps/web
- apps/worker
- packages/db
- packages/core

Tasks:

- initialize workspace
- configure package manager workspaces
- configure TypeScript base settings
- configure shared linting/formatting structure
- set up Next.js app in apps/web
- set up worker app in apps/worker
- set up package boundaries cleanly
- ensure imports between packages are clean and future-proof

Restrictions:

- Do not implement business logic yet
- Do not implement UI beyond a minimal health page
- Do not implement auth yet
- Do not implement queue yet
- Just set up the monorepo foundation properly

After Step 1, stop and output:

- project tree
- created files summary
- install/run commands
- next recommended step

### Phase 2 - Database foundation

#### Step 2

Set up PostgreSQL + Prisma in packages/db.

Tasks:

- add Prisma schema
- configure Prisma client generation
- create initial models for:
  - User
  - Provider
  - SourceItem
  - Job
  - Artifact
  - DownloadToken
  - AuditLog
- define enums for:
  - user roles
  - job statuses
  - artifact kinds
  - provider status
- add indexes and unique constraints where appropriate
- export reusable db client

Requirements:

- keep schema generic and provider-friendly
- do not hardcode one provider into schema
- include createdAt/updatedAt where appropriate
- include nullable fields thoughtfully
- add comments for non-obvious fields

After Step 2, stop and output:

- Prisma schema
- migration instructions
- required DATABASE_URL env
- explanation of model relationships
- next recommended step

### Phase 3 - Shared core package

#### Step 3

Set up packages/core.

Tasks:

- create shared types
- create Zod schemas
- create API response helpers
- create constants/enums
- create provider interface definitions
- create job stage constants
- create reusable error classes

Important:

This package should become the shared backbone for web + worker.

After Step 3, stop and output:

- package structure
- exported modules
- usage examples
- next recommended step

### Phase 4 - Redis + BullMQ foundation

#### Step 4

Set up BullMQ + Redis integration.

Tasks:

- configure Redis connection in shared utilities
- create queue names/constants
- create queue factory
- create first job queue for media processing
- create worker bootstrap in apps/worker
- add health logging for worker startup

Restrictions:

- Do not implement actual processing yet
- Just queue infrastructure

After Step 4, stop and output:

- files created
- REDIS env vars needed
- how to run worker locally
- next recommended step

### Phase 5 - Web API foundation

#### Step 5

Set up REST API foundation in apps/web.

Tasks:

- create standard API response format
- create route handler structure
- create health endpoint
- create initial /api/providers endpoint
- create initial /api/jobs endpoint skeleton
- wire Prisma and shared core package into web app
- add request validation pattern

Restrictions:

- Keep handlers thin
- Use service layer where necessary

After Step 5, stop and output:

- endpoint list
- route structure
- example responses
- next recommended step

### Phase 6 - Provider architecture

#### Step 6

Implement provider registry architecture.

Tasks:

- create generic provider interface
- create provider registry
- create first provider adapter skeleton
- support:
  - matchUrl
  - normalizeUrl
  - extractExternalId
  - resolveMetadata contract
  - getCapabilities contract
  - validateRequest contract
- keep implementation generic and extensible

Restrictions:

- Do not build unsupported or policy-violating functionality
- Focus on clean architecture and placeholder-safe implementation where needed

After Step 6, stop and output:

- provider architecture explanation
- files created
- how to add a second provider later
- next recommended step

### Phase 7 - URL resolution flow

#### Step 7

Implement /api/resolve.

Tasks:

- accept URL input
- validate URL
- detect provider
- normalize URL
- call provider resolver
- return structured metadata + capabilities + warnings
- store/update SourceItem where appropriate

Restrictions:

- Do not implement complex media processing yet
- This is metadata and capability flow first

After Step 7, stop and output:

- request/response example
- files created
- error cases handled
- next recommended step

### Phase 8 - Job creation flow

#### Step 8

Implement job creation.

Tasks:

- POST /api/jobs
- validate requested action
- validate against provider capabilities
- create Job record
- enqueue BullMQ job
- return job id and initial status

Also add:

- GET /api/jobs/:id
- GET /api/jobs for basic history skeleton

After Step 8, stop and output:

- API contract
- queue flow summary
- files created
- next recommended step

### Phase 9 - Worker job processing

#### Step 9

Implement real worker-side job flow.

Tasks:

- consume queued jobs
- update progress/status in DB
- create processing pipeline stages
- prepare structure for:
  - metadata refresh
  - media processing
  - upload
  - finalize
- add robust error handling
- add Winston logs
- keep actual provider-specific heavy logic minimal until structure is approved

After Step 9, stop and output:

- processing lifecycle
- log points
- failure handling strategy
- next recommended step

### Phase 10 - Cloudflare R2 storage

#### Step 10

Integrate Cloudflare R2.

Tasks:

- create storage abstraction
- upload artifacts
- generate signed download URLs
- persist artifact records
- add expiry strategy hooks

After Step 10, stop and output:

- required R2 env vars
- storage module files
- signed URL flow
- next recommended step

### Phase 11 - Auth

#### Step 11

Integrate Auth.js.

Tasks:

- set up auth architecture cleanly
- create user sync logic with Prisma
- support at least one practical auth method first
- add protected route pattern for authenticated job history
- keep guest-friendly architecture in mind if feasible

After Step 11, stop and output:

- auth flow
- env vars
- protected route strategy
- next recommended step

### Phase 12 - Observability

#### Step 12

Integrate Winston + Sentry.

Tasks:

- structured logger
- request correlation support if practical
- worker logs
- API logs
- Sentry in web and worker
- safe error reporting

After Step 12, stop and output:

- logging structure
- sentry setup
- next recommended step

### Phase 13 - Frontend implementation

Only after backend foundation is stable.

Tasks later:

- landing page
- URL input flow
- metadata preview
- job creation UI
- progress tracking UI
- job history UI
- download UI

Use:

- shadcn/ui
- Tailwind
- Framer Motion
- TanStack Query
- Zustand only for local UI state

## General response format for every step

1. Step title
2. Goal
3. What you will implement
4. Code/files
5. Commands to run
6. Env vars needed
7. How to test
8. What remains
9. Wait for my approval before moving to next step

## Start condition

Start now with Phase 1 / Step 1 only.

Important:

Do not proceed beyond Step 1 unless I explicitly say `continue`.
