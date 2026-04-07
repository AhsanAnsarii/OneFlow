import type {
  JsonObject,
  ProviderCapabilityMap,
  ProviderMatchResult,
  ProviderResolutionContext,
  ProviderStatus,
  ResolvedSourceItem,
} from './types';

export interface ProviderValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ProviderResolveInput {
  url: string;
  context?: ProviderResolutionContext;
}

export interface ProviderActionRequest {
  action: string;
  sourceUrl: string;
  options?: JsonObject;
}

export interface ProviderAdapter {
  readonly key: string;
  readonly displayName: string;
  readonly status: ProviderStatus;
  matchUrl(url: string): ProviderMatchResult;
  normalizeUrl(url: string): string;
  extractExternalId(url: string): string | null;
  resolveMetadata(input: ProviderResolveInput): Promise<ResolvedSourceItem>;
  getCapabilities(url: string): Promise<ProviderCapabilityMap> | ProviderCapabilityMap;
  validateRequest(input: ProviderActionRequest): ProviderValidationResult;
}

export interface ProviderRegistry {
  getAll(): ProviderAdapter[];
  getByKey(key: string): ProviderAdapter | null;
  findByUrl(url: string): ProviderAdapter | null;
}

export interface ProviderDescriptor {
  key: string;
  displayName: string;
  status: ProviderStatus;
}
