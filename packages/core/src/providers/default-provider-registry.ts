import type { ProviderRegistry } from '../providers';

import { exampleProvider } from './example-provider';
import { createProviderRegistry } from './provider-registry';

export function createDefaultProviderRegistry(): ProviderRegistry {
  return createProviderRegistry([exampleProvider]);
}

export const defaultProviderRegistry = createDefaultProviderRegistry();
