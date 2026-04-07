import { PROVIDER_STATUSES } from '../constants';
import type {
  ProviderActionRequest,
  ProviderResolveInput,
  ProviderValidationResult,
} from '../providers';
import type {
  ProviderCapabilityMap,
  ProviderMatchResult,
  ResolvedSourceItem,
} from '../types';

import { BaseProviderAdapter } from './base-provider';

const EXAMPLE_PROVIDER_HOSTS = new Set(['example.com', 'www.example.com']);
const EXAMPLE_PROVIDER_ACTIONS = ['metadata.inspect'] as const;

function safeParseUrl(input: string): URL | null {
  try {
    return new URL(input);
  } catch {
    return null;
  }
}

export class ExampleProviderAdapter extends BaseProviderAdapter {
  public constructor() {
    super({
      key: 'example',
      displayName: 'Example Provider',
      status: PROVIDER_STATUSES[0],
    });
  }

  public matchUrl(url: string): ProviderMatchResult {
    const parsedUrl = safeParseUrl(url);

    if (!parsedUrl || !EXAMPLE_PROVIDER_HOSTS.has(parsedUrl.hostname)) {
      return {
        matched: false,
      };
    }

    return {
      matched: true,
      confidence: 1,
    };
  }

  public normalizeUrl(url: string): string {
    const parsedUrl = safeParseUrl(url);

    if (!parsedUrl || !EXAMPLE_PROVIDER_HOSTS.has(parsedUrl.hostname)) {
      return url.trim();
    }

    parsedUrl.hash = '';
    parsedUrl.searchParams.sort();

    if (parsedUrl.pathname.endsWith('/') && parsedUrl.pathname !== '/') {
      parsedUrl.pathname = parsedUrl.pathname.slice(0, -1);
    }

    return parsedUrl.toString();
  }

  public extractExternalId(url: string): string | null {
    const parsedUrl = safeParseUrl(url);

    if (!parsedUrl || !EXAMPLE_PROVIDER_HOSTS.has(parsedUrl.hostname)) {
      return null;
    }

    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    return pathParts.at(-1) ?? null;
  }

  public async resolveMetadata(input: ProviderResolveInput): Promise<ResolvedSourceItem> {
    const normalizedUrl = this.normalizeUrl(input.url);
    const externalId = this.extractExternalId(normalizedUrl) ?? undefined;
    const capabilities = await this.getCapabilities(normalizedUrl);

    return {
      providerKey: this.key,
      originalUrl: input.url,
      normalizedUrl,
      ...(externalId ? { externalId } : {}),
      metadata: {
        ...(externalId ? { externalId } : {}),
        title: 'Example Provider Placeholder Item',
        description:
          'Safe placeholder metadata returned by the example provider adapter until a real provider is approved.',
        raw: {
          resolver: 'example-provider',
          mode: 'placeholder',
        },
      },
      capabilities,
      warnings: [
        'This adapter is a safe example skeleton and does not fetch third-party metadata yet.',
      ],
    };
  }

  public getCapabilities(_url: string): ProviderCapabilityMap {
    return {
      canResolveMetadata: true,
      supportedActions: [...EXAMPLE_PROVIDER_ACTIONS],
      warnings: [
        'Only metadata inspection is exposed for the example provider skeleton.',
      ],
    };
  }

  public validateRequest(input: ProviderActionRequest): ProviderValidationResult {
    const errors: string[] = [];
    const matched = this.matchUrl(input.sourceUrl);

    if (!matched.matched) {
      errors.push('URL does not match the example provider.');
    }

    if (!EXAMPLE_PROVIDER_ACTIONS.includes(input.action as (typeof EXAMPLE_PROVIDER_ACTIONS)[number])) {
      errors.push(
        `Unsupported action "${input.action}". Allowed actions: ${EXAMPLE_PROVIDER_ACTIONS.join(', ')}.`,
      );
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export const exampleProvider = new ExampleProviderAdapter();
