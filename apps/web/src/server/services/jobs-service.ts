import type { z } from 'zod';

import {
  API_ERROR_CODES,
  MEDIA_PROCESSING_JOB_NAMES,
  createMediaProcessingJobOptions,
  createMediaProcessingQueue,
  createR2StorageService,
  jobListQuerySchema,
  type JobSummary,
} from '@oneflow/core';
import { Prisma, db } from '@oneflow/db';

export type JobListQuery = z.infer<typeof jobListQuerySchema>;
export type CreateJobPayload = {
  sourceItemId: string;
  requestedAction: string;
  options?: Record<string, unknown>;
};

import { toArtifactSummary, toJobSummary } from './job-mappers';

export class JobsServiceError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  public constructor(message: string, code: string, statusCode: number) {
    super(message);
    this.name = 'JobsServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface JobsListResponseDto {
  jobs: JobSummary[];
  filters: {
    status?: string;
    providerKey?: string;
  };
  pagination: {
    nextCursor?: string;
    limit: number;
  };
  message: string;
}

function toPrismaJson(
  value: Record<string, unknown> | undefined,
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) {
    return undefined;
  }

  return value as Prisma.InputJsonValue;
}

export async function listJobs(
  query: JobListQuery,
  userId: string,
): Promise<JobsListResponseDto> {
  const limit = query.limit ?? 20;
  const where: Prisma.JobWhereInput = {
    userId,
  };

  if (query.status) {
    where.status = query.status as JobSummary['status'];
  }

  if (query.providerKey) {
    where.provider = {
      is: {
        key: query.providerKey,
      },
    };
  }

  if (query.cursor) {
    where.createdAt = {
      lt: new Date(query.cursor),
    };
  }

  const jobs: Prisma.JobGetPayload<{
    include: {
      provider: {
        select: {
          key: true;
        };
      };
    };
  }>[] = await db.job.findMany({
    where,
    include: {
      provider: {
        select: {
          key: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });

  const summaries = jobs.map(toJobSummary);
  const nextCursor = jobs.length === limit ? jobs.at(-1)?.createdAt.toISOString() : undefined;

  return {
    jobs: summaries,
    filters: {
      ...(query.status ? { status: query.status } : {}),
      ...(query.providerKey ? { providerKey: query.providerKey } : {}),
    },
    pagination: {
      ...(nextCursor ? { nextCursor } : {}),
      limit,
    },
    message: 'Job history loaded successfully.',
  };
}

export async function getJobById(
  jobId: string,
  viewerUserId?: string,
): Promise<{
  job: JobSummary;
  artifacts: ReturnType<typeof toArtifactSummary>[];
}> {
  const job: Prisma.JobGetPayload<{
    include: {
      provider: {
        select: {
          key: true;
        };
      };
      artifacts: true;
    };
  }> | null = await db.job.findUnique({
    where: {
      id: jobId,
    },
    include: {
      provider: {
        select: {
          key: true,
        },
      },
      artifacts: {
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
  });

  if (!job) {
    throw new JobsServiceError('Job not found.', API_ERROR_CODES.notFound, 404);
  }

  if (job.userId && job.userId !== viewerUserId) {
    throw new JobsServiceError('Job not found.', API_ERROR_CODES.notFound, 404);
  }

  return {
    job: toJobSummary(job),
    artifacts: job.artifacts.map((artifact) =>
      toArtifactSummary(
        artifact,
        createR2StorageService().createSignedDownloadUrl(artifact.storageKey),
      ),
    ),
  };
}

export async function createJob(
  payload: CreateJobPayload,
  userId?: string,
): Promise<{ job: JobSummary }> {
  const sourceItem = await db.sourceItem.findUnique({
    where: {
      id: payload.sourceItemId,
    },
    include: {
      provider: true,
    },
  });

  if (!sourceItem) {
    throw new JobsServiceError('Source item not found.', API_ERROR_CODES.notFound, 404);
  }

  const capabilities = sourceItem.capabilities as { supportedActions?: string[] } | null;
  const supportedActions = capabilities?.supportedActions ?? [];

  if (!supportedActions.includes(payload.requestedAction)) {
    throw new JobsServiceError(
      'Requested action is not supported by the resolved provider.',
      API_ERROR_CODES.unsupportedAction,
      400,
    );
  }

  const queuedAt = new Date();
  const data: Prisma.JobUncheckedCreateInput = {
    ...(userId ? { userId } : {}),
    providerId: sourceItem.providerId,
    sourceItemId: sourceItem.id,
    requestedAction: payload.requestedAction,
    status: 'QUEUED',
    stage: 'QUEUED',
    progress: 0,
    queuedAt,
  };

  const optionsJson = toPrismaJson(payload.options);

  if (optionsJson !== undefined) {
    data.options = optionsJson;
  }

  const createdJob: Prisma.JobGetPayload<{
    include: {
      provider: {
        select: {
          key: true;
        };
      };
    };
  }> = await db.job.create({
    data,
    include: {
      provider: {
        select: {
          key: true,
        },
      },
    },
  });

  const queue = createMediaProcessingQueue();
  await queue.add(
    MEDIA_PROCESSING_JOB_NAMES.process,
    {
      jobId: createdJob.id,
      sourceItemId: createdJob.sourceItemId,
      providerKey: createdJob.provider.key,
      requestedAction: createdJob.requestedAction,
      enqueuedAt: queuedAt.toISOString(),
    },
    createMediaProcessingJobOptions({
      jobId: createdJob.id,
    }),
  );
  await queue.close();

  return {
    job: toJobSummary(createdJob),
  };
}
