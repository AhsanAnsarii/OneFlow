import type { ConnectionOptions } from 'bullmq';
import { z } from 'zod';

import { ensureWorkspaceEnvLoaded } from './env';

const booleanFromEnvSchema = z.union([z.boolean(), z.string(), z.number()]).transform((value) => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  const normalized = value.trim().toLowerCase();

  if (['1', 'true', 'yes', 'on'].includes(normalized)) {
    return true;
  }

  if (['0', 'false', 'no', 'off', ''].includes(normalized)) {
    return false;
  }

  return false;
});

const redisEnvSchema = z.object({
  REDIS_HOST: z.string().min(1).default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  REDIS_USERNAME: z.string().min(1).optional(),
  REDIS_PASSWORD: z.string().min(1).optional(),
  REDIS_DB: z.coerce.number().int().min(0).default(0),
  REDIS_TLS_ENABLED: booleanFromEnvSchema.default(false),
  REDIS_QUEUE_PREFIX: z.string().min(1).default('oneflow'),
});

export interface RedisConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db: number;
  tlsEnabled: boolean;
  queuePrefix: string;
}

export type RedisConnectionTarget = 'producer' | 'worker';

export function getRedisConfig(env: NodeJS.ProcessEnv = process.env): RedisConfig {
  ensureWorkspaceEnvLoaded(['REDIS_HOST', 'REDIS_PORT', 'REDIS_USERNAME']);
  const parsed = redisEnvSchema.parse(env);

  return {
    host: parsed.REDIS_HOST,
    port: parsed.REDIS_PORT,
    ...(parsed.REDIS_USERNAME ? { username: parsed.REDIS_USERNAME } : {}),
    ...(parsed.REDIS_PASSWORD ? { password: parsed.REDIS_PASSWORD } : {}),
    db: parsed.REDIS_DB,
    tlsEnabled: parsed.REDIS_TLS_ENABLED,
    queuePrefix: parsed.REDIS_QUEUE_PREFIX,
  };
}

export function createRedisConnection(
  config: RedisConfig,
  target: RedisConnectionTarget = 'producer',
): ConnectionOptions {
  return {
    host: config.host,
    port: config.port,
    ...(config.username ? { username: config.username } : {}),
    ...(config.password ? { password: config.password } : {}),
    db: config.db,
    ...(config.tlsEnabled ? { tls: {} } : {}),
    ...(target === 'worker' ? { maxRetriesPerRequest: null } : {}),
  };
}
