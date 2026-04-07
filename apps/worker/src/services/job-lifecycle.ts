import {
  JOB_STAGES,
  type JobStage,
  type JsonObject,
} from '@oneflow/core';
import { Prisma, db } from '@oneflow/db';

function toPrismaJson(
  value: JsonObject | undefined,
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) {
    return undefined;
  }

  return value as Prisma.InputJsonValue;
}

function asStage(stage: (typeof JOB_STAGES)[number]): JobStage {
  return stage;
}

export async function markJobRunning(jobId: string): Promise<void> {
  await db.job.update({
    where: {
      id: jobId,
    },
    data: {
      status: 'RUNNING',
      stage: asStage('RECEIVED'),
      progress: 5,
      startedAt: new Date(),
      errorCode: null,
      errorMessage: null,
    },
  });
}

export async function updateJobStage(
  jobId: string,
  params: {
    stage: JobStage;
    progress: number;
    resultSummary?: JsonObject;
  },
): Promise<void> {
  const data: Prisma.JobUncheckedUpdateInput = {
    stage: params.stage,
    progress: params.progress,
  };

  const resultSummaryJson = toPrismaJson(params.resultSummary);

  if (resultSummaryJson !== undefined) {
    data.resultSummary = resultSummaryJson;
  }

  await db.job.update({
    where: {
      id: jobId,
    },
    data,
  });
}

export async function markJobSucceeded(
  jobId: string,
  resultSummary?: JsonObject,
): Promise<void> {
  const resultSummaryJson = toPrismaJson(resultSummary);

  await db.job.update({
    where: {
      id: jobId,
    },
    data: {
      status: 'SUCCEEDED',
      stage: asStage('COMPLETED'),
      progress: 100,
      completedAt: new Date(),
      failedAt: null,
      errorCode: null,
      errorMessage: null,
      ...(resultSummaryJson !== undefined ? { resultSummary: resultSummaryJson } : {}),
    },
  });
}

export async function markJobFailed(
  jobId: string,
  params: {
    errorCode: string;
    errorMessage: string;
    resultSummary?: JsonObject;
  },
): Promise<void> {
  const resultSummaryJson = toPrismaJson(params.resultSummary);

  await db.job.update({
    where: {
      id: jobId,
    },
    data: {
      status: 'FAILED',
      stage: asStage('FAILED'),
      progress: 100,
      failedAt: new Date(),
      errorCode: params.errorCode,
      errorMessage: params.errorMessage,
      ...(resultSummaryJson !== undefined ? { resultSummary: resultSummaryJson } : {}),
    },
  });
}
