import { z } from 'zod';

import { ARTIFACT_KINDS, JOB_STATUSES, PROVIDER_STATUSES, USER_ROLES } from '../constants';
import { JOB_STAGES } from '../job-stages';

export const userRoleSchema = z.enum(USER_ROLES);
export const jobStatusSchema = z.enum(JOB_STATUSES);
export const artifactKindSchema = z.enum(ARTIFACT_KINDS);
export const providerStatusSchema = z.enum(PROVIDER_STATUSES);
export const jobStageSchema = z.enum(JOB_STAGES);

export const paginationInputSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export const urlSchema = z.url({ protocol: /^https?$/ });

export const jsonValueSchema: z.ZodType<
  string | number | boolean | null | Record<string, unknown> | unknown[]
> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.record(z.string(), jsonValueSchema), z.array(jsonValueSchema)]),
);

export const metadataSchema = z.object({
  externalId: z.string().min(1).optional(),
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  thumbnailUrl: urlSchema.optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  authorName: z.string().min(1).optional(),
  raw: z.record(z.string(), jsonValueSchema).optional(),
});

export const providerCapabilitiesSchema = z.object({
  canResolveMetadata: z.boolean(),
  supportedActions: z.array(z.string().min(1)).default([]),
  warnings: z.array(z.string().min(1)).optional(),
});

export const resolvedSourceItemSchema = z.object({
  providerKey: z.string().min(1),
  originalUrl: urlSchema,
  normalizedUrl: urlSchema,
  externalId: z.string().min(1).optional(),
  metadata: metadataSchema,
  capabilities: providerCapabilitiesSchema,
  warnings: z.array(z.string().min(1)).default([]),
});

export const sourceItemRecordSummarySchema = z.object({
  id: z.string().min(1),
  providerKey: z.string().min(1),
  canonicalUrl: urlSchema,
  externalId: z.string().min(1).optional(),
  title: z.string().min(1).optional(),
  thumbnailUrl: urlSchema.optional(),
  lastResolvedAt: z.string().datetime().optional(),
});

export const jobSummarySchema = z.object({
  id: z.string().min(1),
  providerKey: z.string().min(1),
  sourceItemId: z.string().min(1),
  requestedAction: z.string().min(1),
  status: jobStatusSchema,
  stage: jobStageSchema.optional(),
  progress: z.number().int().min(0).max(100),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const artifactSummarySchema = z.object({
  id: z.string().min(1),
  kind: artifactKindSchema,
  fileName: z.string().min(1),
  mimeType: z.string().min(1).optional(),
  sizeBytes: z.string().min(1).optional(),
  downloadUrl: urlSchema.optional(),
  downloadUrlExpiresAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
});
