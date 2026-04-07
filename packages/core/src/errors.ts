import { API_ERROR_CODES } from './constants';
import type { ApiErrorCode, ApiErrorDetail } from './types';

export class OneFlowError extends Error {
  public readonly code: ApiErrorCode;
  public readonly statusCode: number;
  public readonly details: ApiErrorDetail[] | undefined;

  public constructor(params: {
    code: ApiErrorCode;
    message: string;
    statusCode?: number;
    details?: ApiErrorDetail[];
    cause?: unknown;
  }) {
    super(params.message, params.cause ? { cause: params.cause } : undefined);
    this.name = 'OneFlowError';
    this.code = params.code;
    this.statusCode = params.statusCode ?? 500;
    this.details = params.details;
  }
}

export class ValidationError extends OneFlowError {
  public constructor(message: string, details?: ApiErrorDetail[]) {
    super({
      code: API_ERROR_CODES.validationFailed,
      message,
      statusCode: 400,
      ...(details ? { details } : {}),
    });
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends OneFlowError {
  public constructor(message: string, code: ApiErrorCode = API_ERROR_CODES.notFound) {
    super({
      code,
      message,
      statusCode: 404,
    });
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends OneFlowError {
  public constructor(message: string, details?: ApiErrorDetail[]) {
    super({
      code: API_ERROR_CODES.conflict,
      message,
      statusCode: 409,
      ...(details ? { details } : {}),
    });
    this.name = 'ConflictError';
  }
}

export class ProviderError extends OneFlowError {
  public constructor(message: string, details?: ApiErrorDetail[]) {
    super({
      code: API_ERROR_CODES.providerUnavailable,
      message,
      statusCode: 503,
      ...(details ? { details } : {}),
    });
    this.name = 'ProviderError';
  }
}
