import type {
  API_ERROR_CODES,
  ARTIFACT_KINDS,
  JOB_STATUSES,
  PACKAGE_BOUNDARIES,
  PROVIDER_STATUSES,
  USER_ROLES,
} from './constants';
import type { JOB_STAGES } from './job-stages';

export type PackageBoundary = (typeof PACKAGE_BOUNDARIES)[number];
export type UserRole = (typeof USER_ROLES)[number];
export type JobStatus = (typeof JOB_STATUSES)[number];
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];
export type JobStage = (typeof JOB_STAGES)[number];
export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };

export interface PaginationInput {
  cursor?: string;
  limit?: number;
}

export interface PaginationResult {
  nextCursor?: string;
  totalCount?: number;
}

export interface ProviderCapabilityMap {
  canResolveMetadata: boolean;
  supportedActions: string[];
  warnings?: string[];
}

export interface ProviderMatchResult {
  matched: boolean;
  confidence?: number;
}

export interface SourceMetadata {
  externalId?: string;
  title?: string;
  description?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  authorName?: string;
  raw?: JsonObject;
}

export interface ProviderResolutionContext {
  requestId?: string;
  userId?: string;
}

export interface ResolvedSourceItem {
  providerKey: string;
  originalUrl: string;
  normalizedUrl: string;
  externalId?: string;
  metadata: SourceMetadata;
  capabilities: ProviderCapabilityMap;
  warnings: string[];
}

export interface SourceItemRecordSummary {
  id: string;
  providerKey: string;
  canonicalUrl: string;
  externalId?: string;
  title?: string;
  thumbnailUrl?: string;
  lastResolvedAt?: string;
}

export interface ResolveUrlResult {
  item: ResolvedSourceItem;
  sourceItem: SourceItemRecordSummary;
}

export interface CreateJobInput {
  sourceItemId: string;
  requestedAction: string;
  options?: JsonObject;
}

export interface JobSummary {
  id: string;
  providerKey: string;
  sourceItemId: string;
  requestedAction: string;
  status: JobStatus;
  stage?: JobStage;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface ArtifactSummary {
  id: string;
  kind: ArtifactKind;
  fileName: string;
  mimeType?: string;
  sizeBytes?: string;
  downloadUrl?: string;
  downloadUrlExpiresAt?: string;
  createdAt: string;
}

export interface ApiErrorDetail {
  code: ApiErrorCode;
  message: string;
  field?: string;
}

export interface ApiResponseMeta {
  requestId?: string;
  pagination?: PaginationResult;
}

export interface ApiSuccessResponse<TData> {
  success: true;
  data: TData;
  meta?: ApiResponseMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
  };
  meta?: ApiResponseMeta;
}

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiErrorResponse;
