import {
  ARTIFACT_KINDS,
  buildArtifactStorageKey,
  createR2StorageService,
  createStorageObjectMetadata,
} from '@oneflow/core';
import { Prisma, db } from '@oneflow/db';

export async function persistGeneratedArtifact(params: {
  jobId: string;
  sourceItemId: string;
  providerKey: string;
  requestedAction: string;
  sourceTitle?: string | null;
}): Promise<{
  artifactId: string;
  storageKey: string;
  fileName: string;
}> {
  const storage = createR2StorageService();
  const createdAt = new Date().toISOString();
  const fileName = `${params.requestedAction}-result.json`;
  const storageKey = buildArtifactStorageKey({
    providerKey: params.providerKey,
    jobId: params.jobId,
    fileName,
  });
  const artifactDocument = createStorageObjectMetadata({
    fileName,
    contentType: 'application/json',
    body: JSON.stringify(
      {
        jobId: params.jobId,
        sourceItemId: params.sourceItemId,
        providerKey: params.providerKey,
        requestedAction: params.requestedAction,
        sourceTitle: params.sourceTitle ?? 'Untitled source item',
        generatedAt: createdAt,
        note: 'Placeholder worker artifact generated during Step 10 storage integration.',
      },
      null,
      2,
    ),
    metadata: {
      artifactKind: ARTIFACT_KINDS[2],
      jobId: params.jobId,
      providerKey: params.providerKey,
    },
  });

  const uploadInput = {
    key: storageKey,
    body: artifactDocument.body,
    contentType: artifactDocument.contentType,
    ...(artifactDocument.metadata ? { metadata: artifactDocument.metadata } : {}),
  };
  const uploadResult = await storage.uploadObject(uploadInput);

  const artifact = await db.artifact.create({
    data: {
      jobId: params.jobId,
      sourceItemId: params.sourceItemId,
      kind: 'METADATA',
      storageBucket: uploadResult.bucket,
      storageKey: uploadResult.key,
      fileName: artifactDocument.fileName,
      mimeType: artifactDocument.contentType,
      sizeBytes: BigInt(artifactDocument.sizeBytes),
      checksumSha256: artifactDocument.checksumSha256,
      metadata: {
        uploadedAt: createdAt,
        etag: uploadResult.etag ?? null,
        requestedAction: params.requestedAction,
        expiryStrategy: {
          mode: 'manual-retention-hook',
          expiresAt: null,
        },
      } satisfies Prisma.InputJsonObject,
      isPrimary: true,
    },
    select: {
      id: true,
      storageKey: true,
      fileName: true,
    },
  });

  return {
    artifactId: artifact.id,
    storageKey: artifact.storageKey,
    fileName: artifact.fileName,
  };
}
