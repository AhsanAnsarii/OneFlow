# OneFlow

Backend-first, provider-based media processing platform built as a Turborepo monorepo.

## Workspace packages

- `apps/web`: Next.js App Router application for the web UI and REST API routes
- `apps/worker`: Node.js worker service for BullMQ consumers
- `packages/core`: shared types, contracts, and reusable domain utilities
- `packages/db`: Prisma schema and database client package

## Quick start

1. Install dependencies with `pnpm install`
2. Start the web app with `pnpm dev:web`
3. Start the worker app with `pnpm dev:worker`
