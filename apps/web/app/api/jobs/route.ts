import { API_ERROR_CODES, createJobRequestSchema, jobListQuerySchema } from '@oneflow/core';

import { error, ok } from '../../../src/server/api/http';
import { parseJsonBody, parseSearchParams } from '../../../src/server/api/validation';
import { getCurrentUser } from '../../../src/server/auth/session';
import { createJob, JobsServiceError, listJobs } from '../../../src/server/services/jobs-service';

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();

  if (!user) {
    return error({
      status: 401,
      code: API_ERROR_CODES.unauthorized,
      message: 'Authentication is required to access job history.',
    });
  }

  const parsedQuery = parseSearchParams(request, jobListQuerySchema);

  if (!parsedQuery.success) {
    return parsedQuery.response;
  }

  const payload = await listJobs(parsedQuery.data, user.id);

  return ok(
    {
      jobs: payload.jobs,
    },
    {
      pagination: {
        ...(payload.pagination.nextCursor ? { nextCursor: payload.pagination.nextCursor } : {}),
      },
    },
  );
}

export async function POST(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  const parsedBody = await parseJsonBody(request, createJobRequestSchema);

  if (!parsedBody.success) {
    return parsedBody.response;
  }

  try {
    const payload = await createJob({
      sourceItemId: parsedBody.data.sourceItemId,
      requestedAction: parsedBody.data.requestedAction,
      ...(parsedBody.data.options ? { options: parsedBody.data.options } : {}),
    }, user?.id);
    return ok(payload);
  } catch (errorValue) {
    if (errorValue instanceof JobsServiceError) {
      return error({
        status: errorValue.statusCode,
        code: errorValue.code as
          | typeof API_ERROR_CODES.notFound
          | typeof API_ERROR_CODES.unsupportedAction,
        message: errorValue.message,
      });
    }

    return error({
      status: 500,
      code: API_ERROR_CODES.internalError,
      message: 'Unexpected job creation failure.',
    });
  }
}
