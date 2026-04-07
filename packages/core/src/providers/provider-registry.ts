import type { ProviderAdapter, ProviderRegistry } from '../providers';

function normalizeProviderKey(key: string): string {
  return key.trim().toLowerCase();
}

export class InMemoryProviderRegistry implements ProviderRegistry {
  private readonly providers: ProviderAdapter[];
  private readonly providersByKey: Map<string, ProviderAdapter>;

  public constructor(providers: ProviderAdapter[]) {
    this.providers = [...providers];
    this.providersByKey = new Map(
      providers.map((provider) => [normalizeProviderKey(provider.key), provider]),
    );
  }

  public getAll(): ProviderAdapter[] {
    return [...this.providers];
  }

  public getByKey(key: string): ProviderAdapter | null {
    return this.providersByKey.get(normalizeProviderKey(key)) ?? null;
  }

  public findByUrl(url: string): ProviderAdapter | null {
    let bestMatch: { provider: ProviderAdapter; confidence: number } | null = null;

    for (const provider of this.providers) {
      const result = provider.matchUrl(url);

      if (!result.matched) {
        continue;
      }

      const confidence = result.confidence ?? 0;

      if (!bestMatch || confidence > bestMatch.confidence) {
        bestMatch = {
          provider,
          confidence,
        };
      }
    }

    return bestMatch?.provider ?? null;
  }
}

export function createProviderRegistry(providers: ProviderAdapter[]): ProviderRegistry {
  return new InMemoryProviderRegistry(providers);
}
