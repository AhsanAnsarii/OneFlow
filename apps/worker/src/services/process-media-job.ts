import {
  JOB_STAGES,
  type JsonObject,
  type MediaProcessingJobData,
} from '@oneflow/core';
import { db } from '@oneflow/db';

import {
  markJobFailed,
  markJobRunning,
  markJobSucceeded,
  updateJobStage,
} from './job-lifecycle';
import { persistGeneratedArtifact } from './artifact-storage';

export class WorkerProcessingError extends Error {
  public readonly code: string;

  public constructor(message: string, code = 'WORKER_PROCESSING_ERROR') {
    super(message);
    this.name = 'WorkerProcessingError';
    this.code = code;
  }
}

function now(): string {
  return new Date().toISOString();
}

async function ensureJobExists(jobId: string): Promise<void> {
  const job = await db.job.findUnique({
    where: {
      id: jobId,
    },
    select: {
      id: true,
    },
  });

  if (!job) {
    throw new WorkerProcessingError(`Job ${jobId} was not found in the database.`, 'JOB_NOT_FOUND');
  }
}

async function ensureSourceItemExists(sourceItemId: string): Promise<{
  id: string;
  title: string | null;
  provider: {
    key: string;
  };
}> {
  const sourceItem = await db.sourceItem.findUnique({
    where: {
      id: sourceItemId,
    },
    include: {
      provider: {
        select: {
          key: true,
        },
      },
    },
  });

  if (!sourceItem) {
    throw new WorkerProcessingError(
      `Source item ${sourceItemId} was not found in the database.`,
      'SOURCE_ITEM_NOT_FOUND',
    );
  }

  return sourceItem;
}

function buildStageSummary(stage: string, payload: JsonObject = {}): JsonObject {
  return {
    stage,
    timestamp: now(),
    ...payload,
  };
}

export async function processMediaJob(payload: MediaProcessingJobData): Promise<void> {
  try {
    await ensureJobExists(payload.jobId);
    await markJobRunning(payload.jobId);

    await updateJobStage(payload.jobId, {
      stage: JOB_STAGES[1],
      progress: 20,
      resultSummary: buildStageSummary(JOB_STAGES[1], {
        requestedAction: payload.requestedAction,
        providerKey: payload.providerKey,
      }),
    });

    const sourceItem = await ensureSourceItemExists(payload.sourceItemId);

    await updateJobStage(payload.jobId, {
      stage: JOB_STAGES[5],
      progress: 65,
      resultSummary: buildStageSummary(JOB_STAGES[5], {
        sourceTitle: sourceItem.title ?? 'Untitled source item',
        providerKey: sourceItem.provider.key,
        mode: 'placeholder-pipeline',
      }),
    });

    const artifact = await persistGeneratedArtifact({
      jobId: payload.jobId,
      sourceItemId: sourceItem.id,
      providerKey: sourceItem.provider.key,
      requestedAction: payload.requestedAction,
      sourceTitle: sourceItem.title,
    });

    await updateJobStage(payload.jobId, {
      stage: JOB_STAGES[7],
      progress: 90,
      resultSummary: buildStageSummary(JOB_STAGES[7], {
        artifactId: artifact.artifactId,
        storageKey: artifact.storageKey,
        note: 'Finalizing placeholder processing flow after artifact upload.',
      }),
    });

    await markJobSucceeded(payload.jobId, {
      stage: JOB_STAGES[8],
      timestamp: now(),
      outcome: 'Worker placeholder pipeline completed successfully.',
      artifactId: artifact.artifactId,
      artifactFileName: artifact.fileName,
      providerKey: payload.providerKey,
      requestedAction: payload.requestedAction,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown worker failure.';
    const code =
      error instanceof WorkerProcessingError ? error.code : 'UNEXPECTED_WORKER_FAILURE';

    await markJobFailed(payload.jobId, {
      errorCode: code,
      errorMessage: message,
      resultSummary: {
        stage: JOB_STAGES[9],
        timestamp: now(),
        failureCode: code,
      },
    });

    throw error;
  }
}
