export const PLATFORM_NAME = 'OneFlow';

export const PACKAGE_BOUNDARIES = ['web', 'worker', 'db', 'core'] as const;

export const USER_ROLES = ['USER', 'ADMIN'] as const;

export const JOB_STATUSES = [
  'PENDING',
  'QUEUED',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
  'CANCELED',
] as const;

export const ARTIFACT_KINDS = ['SOURCE', 'DERIVATIVE', 'METADATA', 'ARCHIVE'] as const;

export const PROVIDER_STATUSES = ['ACTIVE', 'DISABLED', 'DEPRECATED'] as const;

export const API_ERROR_CODES = {
  badRequest: 'BAD_REQUEST',
  unauthorized: 'UNAUTHORIZED',
  forbidden: 'FORBIDDEN',
  notFound: 'NOT_FOUND',
  notImplemented: 'NOT_IMPLEMENTED',
  conflict: 'CONFLICT',
  validationFailed: 'VALIDATION_FAILED',
  providerNotFound: 'PROVIDER_NOT_FOUND',
  providerUnavailable: 'PROVIDER_UNAVAILABLE',
  unsupportedAction: 'UNSUPPORTED_ACTION',
  internalError: 'INTERNAL_ERROR',
} as const;
