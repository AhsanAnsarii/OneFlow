import { ZodError, type ZodType } from 'zod';

import { API_ERROR_CODES, type ApiErrorDetail } from '@oneflow/core';

import { error } from './http';

function mapZodIssues(zodError: ZodError): ApiErrorDetail[] {
  return zodError.issues.map((issue) => ({
    code: API_ERROR_CODES.validationFailed,
    message: issue.message,
    ...(issue.path.length > 0 ? { field: issue.path.join('.') } : {}),
  }));
}

export function parseWithSchema<TOutput>(
  schema: ZodType<TOutput>,
  input: unknown,
): { success: true; data: TOutput } | { success: false; response: Response } {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      response: error({
        status: 400,
        code: API_ERROR_CODES.validationFailed,
        message: 'Request validation failed.',
        details: mapZodIssues(parsed.error),
      }),
    };
  }

  return {
    success: true,
    data: parsed.data,
  };
}

export async function parseJsonBody<TOutput>(
  request: Request,
  schema: ZodType<TOutput>,
): Promise<{ success: true; data: TOutput } | { success: false; response: Response }> {
  try {
    const body = await request.json();
    return parseWithSchema(schema, body);
  } catch {
    return {
      success: false,
      response: error({
        status: 400,
        code: API_ERROR_CODES.badRequest,
        message: 'Request body must be valid JSON.',
      }),
    };
  }
}

export function parseSearchParams<TOutput>(
  request: Request,
  schema: ZodType<TOutput>,
): { success: true; data: TOutput } | { success: false; response: Response } {
  const url = new URL(request.url);
  const query = Object.fromEntries(url.searchParams.entries());

  return parseWithSchema(schema, query);
}
