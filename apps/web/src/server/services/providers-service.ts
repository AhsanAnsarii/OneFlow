import { defaultProviderRegistry } from '@oneflow/core';

export interface ProviderListItemDto {
  key: string;
  displayName: string;
  status: string;
  capabilities: {
    canResolveMetadata: boolean;
    supportedActions: string[];
    warnings: string[] | undefined;
  };
}

export async function listProviders(): Promise<ProviderListItemDto[]> {
  return Promise.all(
    defaultProviderRegistry.getAll().map(async (provider) => {
      const capabilities = await Promise.resolve(
        provider.getCapabilities('https://example.com'),
      );

      return {
        key: provider.key,
        displayName: provider.displayName,
        status: provider.status,
        capabilities: {
          canResolveMetadata: capabilities.canResolveMetadata,
          supportedActions: capabilities.supportedActions,
          warnings: capabilities.warnings,
        },
      };
    }),
  );
}
