import { z } from 'zod';

import { MEDIA_PROCESSING_JOB_NAMES, QUEUE_NAMES } from '../queues';

export const queueNameSchema = z.enum([QUEUE_NAMES.mediaProcessing]);

export const mediaProcessingJobNameSchema = z.enum([MEDIA_PROCESSING_JOB_NAMES.process]);

export const mediaProcessingJobDataSchema = z.object({
  jobId: z.string().min(1),
  sourceItemId: z.string().min(1),
  providerKey: z.string().min(1),
  requestedAction: z.string().min(1),
  requestedByUserId: z.string().min(1).optional(),
  enqueuedAt: z.string().datetime(),
});
