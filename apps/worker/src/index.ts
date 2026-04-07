import { Worker } from 'bullmq';
import {
  MEDIA_PROCESSING_JOB_NAMES,
  PLATFORM_NAME,
  QUEUE_NAMES,
  createRedisConnection,
  getRedisConfig,
  mediaProcessingJobDataSchema,
} from '@oneflow/core';

import { processMediaJob } from './services/process-media-job';

async function bootstrap(): Promise<void> {
  const redisConfig = getRedisConfig();
  const worker = new Worker(
    QUEUE_NAMES.mediaProcessing,
    async (job) => {
      const parsedPayload = mediaProcessingJobDataSchema.parse(job.data);
      const payload = {
        jobId: parsedPayload.jobId,
        sourceItemId: parsedPayload.sourceItemId,
        providerKey: parsedPayload.providerKey,
        requestedAction: parsedPayload.requestedAction,
        enqueuedAt: parsedPayload.enqueuedAt,
        ...(parsedPayload.requestedByUserId
          ? { requestedByUserId: parsedPayload.requestedByUserId }
          : {}),
      };

      console.log(
        `[${new Date().toISOString()}] ${PLATFORM_NAME} worker accepted job ${job.id ?? 'unknown'} ` +
          `(${MEDIA_PROCESSING_JOB_NAMES.process}) for source ${payload.sourceItemId}.`,
      );

      await processMediaJob(payload);
    },
    {
      connection: createRedisConnection(redisConfig, 'worker'),
      prefix: redisConfig.queuePrefix,
      concurrency: 4,
    },
  );

  worker.on('completed', (job) => {
    console.log(
      `[${new Date().toISOString()}] Media job ${job.id ?? 'unknown'} completed and database status was finalized.`,
    );
  });

  worker.on('failed', (job, error) => {
    console.error(
      `[${new Date().toISOString()}] Media job ${job?.id ?? 'unknown'} failed after lifecycle update: ${error.message}`,
    );
  });

  worker.on('error', (error) => {
    console.error(`[${new Date().toISOString()}] Worker connection error: ${error.message}`);
  });

  await worker.waitUntilReady();

  console.log(
    `[${new Date().toISOString()}] ${PLATFORM_NAME} worker connected to Redis ` +
      `${redisConfig.host}:${redisConfig.port}/${redisConfig.db} and listening on ` +
      `${redisConfig.queuePrefix}:${QUEUE_NAMES.mediaProcessing}.`,
  );

  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    console.log(`[${new Date().toISOString()}] Received ${signal}. Closing worker...`);
    await worker.close();
    console.log(`[${new Date().toISOString()}] Worker closed cleanly.`);
    process.exit(0);
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

void bootstrap().catch((error: Error) => {
  console.error(`[${new Date().toISOString()}] Worker bootstrap failed: ${error.message}`);
  process.exit(1);
});
