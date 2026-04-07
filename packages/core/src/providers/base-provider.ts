import { PROVIDER_STATUSES } from '../constants';
import type {
  ProviderActionRequest,
  ProviderAdapter,
  ProviderResolveInput,
  ProviderValidationResult,
} from '../providers';
import type {
  ProviderCapabilityMap,
  ProviderMatchResult,
  ProviderStatus,
  ResolvedSourceItem,
} from '../types';

export interface BaseProviderAdapterOptions {
  key: string;
  displayName: string;
  status?: ProviderStatus;
}

export abstract class BaseProviderAdapter implements ProviderAdapter {
  public readonly key: string;
  public readonly displayName: string;
  public readonly status: ProviderStatus;

  protected constructor(options: BaseProviderAdapterOptions) {
    this.key = options.key;
    this.displayName = options.displayName;
    this.status = options.status ?? PROVIDER_STATUSES[0];
  }

  public abstract matchUrl(url: string): ProviderMatchResult;

  public abstract normalizeUrl(url: string): string;

  public abstract extractExternalId(url: string): string | null;

  public abstract resolveMetadata(input: ProviderResolveInput): Promise<ResolvedSourceItem>;

  public abstract getCapabilities(url: string): Promise<ProviderCapabilityMap> | ProviderCapabilityMap;

  public abstract validateRequest(input: ProviderActionRequest): ProviderValidationResult;
}
