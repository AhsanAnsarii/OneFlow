import { API_ERROR_CODES, resolveUrlRequestSchema } from '@oneflow/core';

import { error, ok } from '../../../src/server/api/http';
import { parseJsonBody } from '../../../src/server/api/validation';
import { ResolveUrlServiceError, resolveUrl } from '../../../src/server/services/resolve-service';

export async function POST(request: Request): Promise<Response> {
  const parsedBody = await parseJsonBody(request, resolveUrlRequestSchema);

  if (!parsedBody.success) {
    return parsedBody.response;
  }

  try {
    const payload = await resolveUrl(parsedBody.data);

    return ok(payload);
  } catch (errorValue) {
    if (errorValue instanceof ResolveUrlServiceError) {
      return error({
        status: errorValue.statusCode,
        code: errorValue.code as
          | typeof API_ERROR_CODES.providerNotFound
          | typeof API_ERROR_CODES.providerUnavailable,
        message: errorValue.message,
      });
    }

    return error({
      status: 500,
      code: API_ERROR_CODES.internalError,
      message: 'Unexpected resolve failure.',
    });
  }
}
