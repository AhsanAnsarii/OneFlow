import { API_ERROR_CODES } from '@oneflow/core';

import { error, ok } from '../../../../src/server/api/http';
import { getCurrentUser } from '../../../../src/server/auth/session';
import { getJobById, JobsServiceError } from '../../../../src/server/services/jobs-service';

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { id } = await context.params;
  const user = await getCurrentUser();

  try {
    const payload = await getJobById(id, user?.id);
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
      message: 'Unexpected job lookup failure.',
    });
  }
}
