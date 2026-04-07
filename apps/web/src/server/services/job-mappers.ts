import type { ArtifactSummary, JobSummary } from '@oneflow/core';

type JobWithProvider = {
  id: string;
  sourceItemId: string;
  requestedAction: string;
  status: JobSummary['status'];
  stage: string | null;
  progress: number;
  createdAt: Date;
  updatedAt: Date;
  provider: {
    key: string;
  };
};

type ArtifactRecord = {
  id: string;
  kind: ArtifactSummary['kind'];
  storageKey: string;
  fileName: string;
  mimeType: string | null;
  sizeBytes: bigint | null;
  createdAt: Date;
};

export function toJobSummary(job: JobWithProvider): JobSummary {
  const baseSummary = {
    id: job.id,
    providerKey: job.provider.key,
    sourceItemId: job.sourceItemId,
    requestedAction: job.requestedAction,
    status: job.status,
    progress: job.progress ?? 0,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };

  if (job.stage) {
    return {
      ...baseSummary,
      stage: job.stage as NonNullable<JobSummary['stage']>,
    };
  }

  return baseSummary;
}

export function toArtifactSummary(
  artifact: ArtifactRecord,
  download?: {
    url: string;
    expiresAt: string;
  },
): ArtifactSummary {
  const summary: ArtifactSummary = {
    id: artifact.id,
    kind: artifact.kind,
    fileName: artifact.fileName,
    createdAt: artifact.createdAt.toISOString(),
  };

  if (artifact.mimeType) {
    summary.mimeType = artifact.mimeType;
  }

  if (artifact.sizeBytes !== null) {
    summary.sizeBytes = artifact.sizeBytes.toString();
  }

  if (download) {
    summary.downloadUrl = download.url;
    summary.downloadUrlExpiresAt = download.expiresAt;
  }

  return summary;
}
