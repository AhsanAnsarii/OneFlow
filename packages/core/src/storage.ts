import { createHash, createHmac } from 'node:crypto';

import { z } from 'zod';

import { ensureWorkspaceEnvLoaded } from './env';

const r2EnvSchema = z.object({
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET: z.string().min(1),
  R2_ARTIFACT_PREFIX: z.string().min(1).default('artifacts'),
  R2_DOWNLOAD_URL_TTL_SECONDS: z.coerce.number().int().min(1).max(604_800).default(900),
});

const textEncoder = new TextEncoder();
const AWS_ALGORITHM = 'AWS4-HMAC-SHA256';
const AWS_REGION = 'auto';
const AWS_SERVICE = 's3';
const UNSIGNED_PAYLOAD = 'UNSIGNED-PAYLOAD';

export interface R2StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  artifactPrefix: string;
  downloadUrlTtlSeconds: number;
}

export interface StorageObjectMetadata {
  contentType: string;
  sizeBytes: number;
  fileName: string;
  checksumSha256: string;
  metadata?: Record<string, string>;
}

export interface StorageUploadInput {
  key: string;
  body: Uint8Array;
  contentType: string;
  metadata?: Record<string, string>;
}

export interface StorageUploadResult {
  bucket: string;
  key: string;
  etag?: string;
}

export interface SignedDownloadUrl {
  url: string;
  expiresAt: string;
}

export interface StorageProvider {
  uploadObject(input: StorageUploadInput): Promise<StorageUploadResult>;
  createSignedDownloadUrl(key: string, expiresInSeconds?: number): SignedDownloadUrl;
}

type SignedRequestParts = {
  url: URL;
  authorizationHeader: string;
  amzDate: string;
  payloadHash: string;
};

function hashHex(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function hmac(key: Buffer | string, value: string, encoding?: 'hex'): Buffer | string {
  const digest = createHmac('sha256', key).update(value).digest();

  if (encoding === 'hex') {
    return digest.toString('hex');
  }

  return digest;
}

function toAmzDate(date: Date): { shortDate: string; longDate: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    shortDate: iso.slice(0, 8),
    longDate: iso,
  };
}

function encodeKey(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function createSigningKey(secretAccessKey: string, shortDate: string): Buffer {
  const dateKey = hmac(`AWS4${secretAccessKey}`, shortDate) as Buffer;
  const regionKey = hmac(dateKey, AWS_REGION) as Buffer;
  const serviceKey = hmac(regionKey, AWS_SERVICE) as Buffer;
  return hmac(serviceKey, 'aws4_request') as Buffer;
}

function createCanonicalHeaders(headers: Record<string, string>): {
  canonicalHeaders: string;
  signedHeaders: string;
} {
  const normalizedEntries = Object.entries(headers)
    .map(([key, value]) => [key.toLowerCase().trim(), value.trim()] as const)
    .sort(([left], [right]) => left.localeCompare(right));

  return {
    canonicalHeaders: normalizedEntries
      .map(([key, value]) => `${key}:${value}\n`)
      .join(''),
    signedHeaders: normalizedEntries.map(([key]) => key).join(';'),
  };
}

function createQueryString(params: Record<string, string>): string {
  return Object.entries(params)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

export function getR2StorageConfig(env: NodeJS.ProcessEnv = process.env): R2StorageConfig {
  ensureWorkspaceEnvLoaded(['R2_ACCOUNT_ID', 'R2_BUCKET', 'R2_ACCESS_KEY_ID']);
  const parsed = r2EnvSchema.parse(env);

  return {
    accountId: parsed.R2_ACCOUNT_ID,
    accessKeyId: parsed.R2_ACCESS_KEY_ID,
    secretAccessKey: parsed.R2_SECRET_ACCESS_KEY,
    bucket: parsed.R2_BUCKET,
    artifactPrefix: parsed.R2_ARTIFACT_PREFIX.replace(/^\/+|\/+$/g, ''),
    downloadUrlTtlSeconds: parsed.R2_DOWNLOAD_URL_TTL_SECONDS,
  };
}

export function buildArtifactStorageKey(params: {
  providerKey: string;
  jobId: string;
  fileName: string;
  artifactPrefix?: string;
}): string {
  const safeFileName = params.fileName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  const prefix = params.artifactPrefix?.replace(/^\/+|\/+$/g, '') ?? 'artifacts';

  return `${prefix}/${params.providerKey}/${params.jobId}/${safeFileName || 'artifact.bin'}`;
}

export function createStorageObjectMetadata(params: {
  body: string | Uint8Array;
  fileName: string;
  contentType: string;
  metadata?: Record<string, string>;
}): StorageObjectMetadata & { body: Uint8Array } {
  const body =
    typeof params.body === 'string' ? textEncoder.encode(params.body) : Uint8Array.from(params.body);

  return {
    body,
    contentType: params.contentType,
    fileName: params.fileName,
    sizeBytes: body.byteLength,
    checksumSha256: hashHex(body),
    ...(params.metadata ? { metadata: params.metadata } : {}),
  };
}

export class R2StorageService implements StorageProvider {
  public constructor(private readonly config: R2StorageConfig) {}

  public createSignedDownloadUrl(
    key: string,
    expiresInSeconds = this.config.downloadUrlTtlSeconds,
  ): SignedDownloadUrl {
    const requestDate = new Date();
    const { shortDate, longDate } = toAmzDate(requestDate);
    const host = `${this.config.bucket}.${this.config.accountId}.r2.cloudflarestorage.com`;
    const credentialScope = `${shortDate}/${AWS_REGION}/${AWS_SERVICE}/aws4_request`;
    const canonicalUri = `/${encodeKey(key)}`;
    const queryParams = {
      'X-Amz-Algorithm': AWS_ALGORITHM,
      'X-Amz-Content-Sha256': UNSIGNED_PAYLOAD,
      'X-Amz-Credential': `${this.config.accessKeyId}/${credentialScope}`,
      'X-Amz-Date': longDate,
      'X-Amz-Expires': String(expiresInSeconds),
      'X-Amz-SignedHeaders': 'host',
      'x-id': 'GetObject',
    };
    const canonicalQueryString = createQueryString(queryParams);
    const canonicalRequest = [
      'GET',
      canonicalUri,
      canonicalQueryString,
      `host:${host}\n`,
      'host',
      UNSIGNED_PAYLOAD,
    ].join('\n');
    const stringToSign = [
      AWS_ALGORITHM,
      longDate,
      credentialScope,
      hashHex(canonicalRequest),
    ].join('\n');
    const signature = hmac(
      createSigningKey(this.config.secretAccessKey, shortDate),
      stringToSign,
      'hex',
    ) as string;
    const url = `https://${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;

    return {
      url,
      expiresAt: new Date(requestDate.getTime() + expiresInSeconds * 1000).toISOString(),
    };
  }

  public async uploadObject(input: StorageUploadInput): Promise<StorageUploadResult> {
    const signedRequest = this.createSignedPutRequest(input);
    const response = await fetch(signedRequest.url, {
      method: 'PUT',
      headers: {
        authorization: signedRequest.authorizationHeader,
        'content-length': String(input.body.byteLength),
        'content-type': input.contentType,
        host: signedRequest.url.host,
        'x-amz-content-sha256': signedRequest.payloadHash,
        'x-amz-date': signedRequest.amzDate,
        ...(input.metadata
          ? Object.fromEntries(
              Object.entries(input.metadata).map(([key, value]) => [
                `x-amz-meta-${key.toLowerCase()}`,
                value,
              ]),
            )
          : {}),
      },
      body: new Blob([Uint8Array.from(input.body)], { type: input.contentType }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `R2 upload failed with status ${response.status}: ${errorBody || 'No response body.'}`,
      );
    }

    const result: StorageUploadResult = {
      bucket: this.config.bucket,
      key: input.key,
    };

    const etag = response.headers.get('etag');

    if (etag) {
      result.etag = etag;
    }

    return result;
  }

  private createSignedPutRequest(input: StorageUploadInput): SignedRequestParts {
    const requestDate = new Date();
    const { shortDate, longDate } = toAmzDate(requestDate);
    const host = `${this.config.accountId}.r2.cloudflarestorage.com`;
    const payloadHash = hashHex(input.body);
    const canonicalUri = `/${this.config.bucket}/${encodeKey(input.key)}`;
    const headers = {
      'content-length': String(input.body.byteLength),
      'content-type': input.contentType,
      host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': longDate,
      ...(input.metadata
        ? Object.fromEntries(
            Object.entries(input.metadata).map(([key, value]) => [
              `x-amz-meta-${key.toLowerCase()}`,
              value,
            ]),
          )
        : {}),
    };
    const { canonicalHeaders, signedHeaders } = createCanonicalHeaders(headers);
    const credentialScope = `${shortDate}/${AWS_REGION}/${AWS_SERVICE}/aws4_request`;
    const canonicalRequest = [
      'PUT',
      canonicalUri,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');
    const stringToSign = [
      AWS_ALGORITHM,
      longDate,
      credentialScope,
      hashHex(canonicalRequest),
    ].join('\n');
    const signature = hmac(
      createSigningKey(this.config.secretAccessKey, shortDate),
      stringToSign,
      'hex',
    ) as string;

    return {
      url: new URL(`https://${host}${canonicalUri}`),
      authorizationHeader:
        `${AWS_ALGORITHM} Credential=${this.config.accessKeyId}/${credentialScope}, ` +
        `SignedHeaders=${signedHeaders}, Signature=${signature}`,
      amzDate: longDate,
      payloadHash,
    };
  }
}

export function createR2StorageService(config = getR2StorageConfig()): StorageProvider {
  return new R2StorageService(config);
}
