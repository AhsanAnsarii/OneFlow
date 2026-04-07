# OneFlow Project Rules

## Core execution rules

### Rule 1

Do not generate the whole project at once. Build it incrementally and stop after Step 1.

### Rule 2

Continue the project from the previously completed step.

Rules:

- Only implement one step at a time
- Do not skip ahead
- Keep code production-ready
- Keep architecture aligned with:
  Turborepo + Next.js + PostgreSQL + Prisma + BullMQ + self-hosted Redis + FFmpeg + Cloudflare R2 + Auth.js + Tailwind + shadcn + Framer Motion + TanStack Query + Zustand + Sentry + Winston
- Keep backend-first approach
- Keep provider-based generic architecture
- Keep route handlers thin
- Put business logic into shared modules/services
- At the end of this step, stop and summarize:
  - completed work
  - created/updated files
  - commands to run
  - env vars needed
  - how to test
  - what the next step is

Final instruction:

Now implement only the next approved step.
