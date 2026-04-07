import { API_ERROR_CODES } from './constants';
import type {
  ApiErrorCode,
  ApiErrorDetail,
  ApiErrorResponse,
  ApiResponse,
  ApiResponseMeta,
  ApiSuccessResponse,
} from './types';

export function createSuccessResponse<TData>(
  data: TData,
  meta?: ApiResponseMeta,
): ApiSuccessResponse<TData> {
  return {
    success: true,
    data,
    ...(meta ? { meta } : {}),
  };
}

export function createErrorResponse(params: {
  code?: ApiErrorCode;
  message: string;
  details?: ApiErrorDetail[];
  meta?: ApiResponseMeta;
}): ApiErrorResponse {
  return {
    success: false,
    error: {
      code: params.code ?? API_ERROR_CODES.internalError,
      message: params.message,
      ...(params.details ? { details: params.details } : {}),
    },
    ...(params.meta ? { meta: params.meta } : {}),
  };
}

export function isSuccessResponse<TData>(
  response: ApiResponse<TData>,
): response is ApiSuccessResponse<TData> {
  return response.success;
}
