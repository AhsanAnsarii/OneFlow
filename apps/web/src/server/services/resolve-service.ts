import {
  API_ERROR_CODES,
  defaultProviderRegistry,
  type ProviderCapabilityMap,
  type ResolveUrlResult,
} from '@oneflow/core';
import { Prisma, db } from '@oneflow/db';

function toNullableString(value: string | undefined): string | null {
  return value ?? null;
}

function toInputJsonValue(value: unknown): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) {
    return undefined;
  }

  return value as Prisma.InputJsonValue;
}

function toPrismaJsonObject(value: Record<string, unknown>): Prisma.InputJsonObject {
  return value as unknown as Prisma.InputJsonObject;
}

function toCapabilitiesJson(
  value: ProviderCapabilityMap,
): Prisma.InputJsonObject {
  return toPrismaJsonObject({
    canResolveMetadata: value.canResolveMetadata,
    supportedActions: value.supportedActions,
    ...(value.warnings ? { warnings: value.warnings } : {}),
  });
}

function getBaseUrl(input: string): string | null {
  try {
    return new URL(input).origin;
  } catch {
    return null;
  }
}

export class ResolveUrlServiceError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  public constructor(message: string, code: string, statusCode: number) {
    super(message);
    this.name = 'ResolveUrlServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export async function resolveUrl(input: { url: string }): Promise<ResolveUrlResult> {
  const providerAdapter = defaultProviderRegistry.findByUrl(input.url);

  if (!providerAdapter) {
    throw new ResolveUrlServiceError(
      'No provider is registered for the supplied URL.',
      API_ERROR_CODES.providerNotFound,
      404,
    );
  }

  const resolvedItem = await providerAdapter.resolveMetadata({
    url: input.url,
  });

  const capabilities = await Promise.resolve(
    providerAdapter.getCapabilities(resolvedItem.normalizedUrl),
  );

  const warnings = Array.from(
    new Set([...(resolvedItem.warnings ?? []), ...(capabilities.warnings ?? [])]),
  );
  const capabilitiesJson = toCapabilitiesJson(capabilities);
  const metadataJson = toInputJsonValue(resolvedItem.metadata.raw);

  const providerRecord = await db.provider.upsert({
    where: {
      key: providerAdapter.key,
    },
    update: {
      name: providerAdapter.displayName,
      status: providerAdapter.status,
      baseUrl: getBaseUrl(resolvedItem.normalizedUrl),
      capabilities: capabilitiesJson,
    },
    create: {
      key: providerAdapter.key,
      name: providerAdapter.displayName,
      status: providerAdapter.status,
      baseUrl: getBaseUrl(resolvedItem.normalizedUrl),
      capabilities: capabilitiesJson,
    },
  });

  const sourceItemRecord = await db.sourceItem.upsert({
    where: {
      canonicalUrl: resolvedItem.normalizedUrl,
    },
    update: {
      providerId: providerRecord.id,
      originalUrl: input.url,
      externalId: toNullableString(resolvedItem.externalId),
      title: toNullableString(resolvedItem.metadata.title),
      description: toNullableString(resolvedItem.metadata.description),
      thumbnailUrl: toNullableString(resolvedItem.metadata.thumbnailUrl),
      ...(metadataJson !== undefined ? { metadata: metadataJson } : {}),
      capabilities: capabilitiesJson,
      lastResolvedAt: new Date(),
    },
    create: {
      providerId: providerRecord.id,
      originalUrl: input.url,
      canonicalUrl: resolvedItem.normalizedUrl,
      externalId: toNullableString(resolvedItem.externalId),
      title: toNullableString(resolvedItem.metadata.title),
      description: toNullableString(resolvedItem.metadata.description),
      thumbnailUrl: toNullableString(resolvedItem.metadata.thumbnailUrl),
      ...(metadataJson !== undefined ? { metadata: metadataJson } : {}),
      capabilities: capabilitiesJson,
      lastResolvedAt: new Date(),
    },
  });

  return {
    item: {
      ...resolvedItem,
      capabilities,
      warnings,
    },
    sourceItem: {
      id: sourceItemRecord.id,
      providerKey: providerAdapter.key,
      canonicalUrl: sourceItemRecord.canonicalUrl,
      ...(sourceItemRecord.externalId ? { externalId: sourceItemRecord.externalId } : {}),
      ...(sourceItemRecord.title ? { title: sourceItemRecord.title } : {}),
      ...(sourceItemRecord.thumbnailUrl ? { thumbnailUrl: sourceItemRecord.thumbnailUrl } : {}),
      ...(sourceItemRecord.lastResolvedAt
        ? { lastResolvedAt: sourceItemRecord.lastResolvedAt.toISOString() }
        : {}),
    },
  };
}
