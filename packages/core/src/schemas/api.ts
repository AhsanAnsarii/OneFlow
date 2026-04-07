import { z } from 'zod';

import { API_ERROR_CODES } from '../constants';
import {
  artifactSummarySchema,
  jobSummarySchema,
  paginationInputSchema,
  providerCapabilitiesSchema,
  resolvedSourceItemSchema,
  sourceItemRecordSummarySchema,
} from './common';

export const apiErrorCodeSchema = z.enum([
  API_ERROR_CODES.badRequest,
  API_ERROR_CODES.unauthorized,
  API_ERROR_CODES.forbidden,
  API_ERROR_CODES.notFound,
  API_ERROR_CODES.notImplemented,
  API_ERROR_CODES.conflict,
  API_ERROR_CODES.validationFailed,
  API_ERROR_CODES.providerNotFound,
  API_ERROR_CODES.providerUnavailable,
  API_ERROR_CODES.unsupportedAction,
  API_ERROR_CODES.internalError,
]);

export const apiErrorDetailSchema = z.object({
  code: apiErrorCodeSchema,
  message: z.string().min(1),
  field: z.string().min(1).optional(),
});

export const apiResponseMetaSchema = z.object({
  requestId: z.string().min(1).optional(),
  pagination: z
    .object({
      nextCursor: z.string().min(1).optional(),
      totalCount: z.number().int().nonnegative().optional(),
    })
    .optional(),
});

export const createApiSuccessSchema = <TData extends z.ZodTypeAny>(dataSchema: TData) =>
  z.object({
    success: z.literal(true),
    data: dataSchema,
    meta: apiResponseMetaSchema.optional(),
  });

export const createApiErrorSchema = () =>
  z.object({
    success: z.literal(false),
    error: z.object({
      code: apiErrorCodeSchema,
      message: z.string().min(1),
      details: z.array(apiErrorDetailSchema).optional(),
    }),
    meta: apiResponseMetaSchema.optional(),
  });

export const providerListItemSchema = z.object({
  key: z.string().min(1),
  displayName: z.string().min(1),
  status: z.string().min(1),
  capabilities: providerCapabilitiesSchema,
});

export const providersResponseSchema = createApiSuccessSchema(
  z.object({
    providers: z.array(providerListItemSchema),
  }),
);

export const resolveUrlRequestSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
});

export const resolveUrlResponseSchema = createApiSuccessSchema(
  z.object({
    item: resolvedSourceItemSchema,
    sourceItem: sourceItemRecordSummarySchema,
  }),
);

export const createJobRequestSchema = z.object({
  sourceItemId: z.string().min(1),
  requestedAction: z.string().min(1),
  options: z.record(z.string(), z.unknown()).optional(),
});

export const jobListQuerySchema = paginationInputSchema.extend({
  status: z.string().min(1).optional(),
  providerKey: z.string().min(1).optional(),
});

export const jobDetailResponseSchema = createApiSuccessSchema(
  z.object({
    job: jobSummarySchema,
    artifacts: z.array(artifactSummarySchema).default([]),
  }),
);

export const jobsListResponseSchema = createApiSuccessSchema(
  z.object({
    jobs: z.array(jobSummarySchema),
  }),
);
