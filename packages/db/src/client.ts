import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function parseEnvValue(rawValue: string): string {
  const trimmed = rawValue.trim();

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

function loadEnvFile(filePath: string): void {
  const fileContents = readFileSync(filePath, 'utf8');

  for (const line of fileContents.split(/\r?\n/)) {
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmedLine.indexOf('=');

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmedLine.slice(0, separatorIndex).trim();
    const value = parseEnvValue(trimmedLine.slice(separatorIndex + 1));

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function ensureWorkspaceEnvLoaded(): void {
  if (process.env.DATABASE_URL) {
    return;
  }

  const currentFileDirectory = dirname(fileURLToPath(import.meta.url));
  const workspaceRoot = resolve(currentFileDirectory, '../../..');
  const candidateFiles = ['.env.local', '.env'];

  for (const fileName of candidateFiles) {
    const filePath = resolve(workspaceRoot, fileName);

    if (!existsSync(filePath)) {
      continue;
    }

    loadEnvFile(filePath);

    if (process.env.DATABASE_URL) {
      return;
    }
  }
}

ensureWorkspaceEnvLoaded();

const require = createRequire(import.meta.url);
const { PrismaClient, Prisma } = require('@prisma/client') as typeof import('@prisma/client');
type PrismaClientInstance = InstanceType<typeof PrismaClient>;

declare global {
  // Reuse the Prisma client during hot reload in local development.
  // eslint-disable-next-line no-var
  var __oneflowPrisma__: PrismaClientInstance | undefined;
}

const prismaClient =
  globalThis.__oneflowPrisma__ ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__oneflowPrisma__ = prismaClient;
}

export const db = prismaClient;
export { Prisma } from '@prisma/client';
