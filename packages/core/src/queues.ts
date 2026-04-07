import { Queue, type DefaultJobOptions, type JobsOptions, type QueueOptions } from 'bullmq';

import { createRedisConnection, getRedisConfig } from './redis';

export const QUEUE_NAMES = {
  mediaProcessing: 'media-processing',
} as const;

export const MEDIA_PROCESSING_JOB_NAMES = {
  process: 'media-processing.process',
} as const;

export interface MediaProcessingJobData {
  jobId: string;
  sourceItemId: string;
  providerKey: string;
  requestedAction: string;
  requestedByUserId?: string;
  enqueuedAt: string;
}

export const DEFAULT_QUEUE_JOB_OPTIONS: DefaultJobOptions = {
  attempts: 3,
  removeOnComplete: 1000,
  removeOnFail: 5000,
  backoff: {
    type: 'exponential',
    delay: 5_000,
  },
};

function createQueueOptions(overrides?: Omit<QueueOptions, 'connection' | 'prefix'>): QueueOptions {
  const redisConfig = getRedisConfig();

  return {
    connection: createRedisConnection(redisConfig, 'producer'),
    prefix: redisConfig.queuePrefix,
    defaultJobOptions: DEFAULT_QUEUE_JOB_OPTIONS,
    ...overrides,
  };
}

export function createQueue<TData>(
  name: string,
  options?: Omit<QueueOptions, 'connection' | 'prefix'>,
): Queue<TData> {
  return new Queue<TData>(name, createQueueOptions(options));
}

export function createMediaProcessingQueue(
  options?: Omit<QueueOptions, 'connection' | 'prefix'>,
): Queue<MediaProcessingJobData> {
  return createQueue<MediaProcessingJobData>(QUEUE_NAMES.mediaProcessing, options);
}

export function createMediaProcessingJobOptions(overrides?: JobsOptions): JobsOptions {
  return {
    ...DEFAULT_QUEUE_JOB_OPTIONS,
    ...overrides,
  };
}
