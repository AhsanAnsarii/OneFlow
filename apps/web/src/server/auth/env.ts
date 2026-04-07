import { ensureWorkspaceEnvLoaded } from '@oneflow/core';
import { z } from 'zod';

const authEnvironmentSchema = z.object({
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters long.'),
  AUTH_GITHUB_ID: z.string().min(1, 'AUTH_GITHUB_ID is required.'),
  AUTH_GITHUB_SECRET: z.string().min(1, 'AUTH_GITHUB_SECRET is required.'),
});

export type AuthEnvironment = z.infer<typeof authEnvironmentSchema>;

let cachedAuthEnvironment: AuthEnvironment | null = null;

export function getAuthEnvironment(): AuthEnvironment {
  if (cachedAuthEnvironment) {
    return cachedAuthEnvironment;
  }

  ensureWorkspaceEnvLoaded(['AUTH_SECRET', 'AUTH_GITHUB_ID', 'AUTH_GITHUB_SECRET']);
  cachedAuthEnvironment = authEnvironmentSchema.parse(process.env);

  return cachedAuthEnvironment;
}
