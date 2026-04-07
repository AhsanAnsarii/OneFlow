import { NextResponse } from 'next/server';

import { createErrorResponse, createSuccessResponse, type ApiErrorCode, type ApiErrorDetail, type ApiResponseMeta } from '@oneflow/core';

export function ok<TData>(data: TData, meta?: ApiResponseMeta): NextResponse {
  return NextResponse.json(createSuccessResponse(data, meta));
}

export function error(params: {
  status: number;
  code?: ApiErrorCode;
  message: string;
  details?: ApiErrorDetail[];
  meta?: ApiResponseMeta;
}): NextResponse {
  return NextResponse.json(
    createErrorResponse({
      message: params.message,
      ...(params.code ? { code: params.code } : {}),
      ...(params.details ? { details: params.details } : {}),
      ...(params.meta ? { meta: params.meta } : {}),
    }),
    { status: params.status },
  );
}
