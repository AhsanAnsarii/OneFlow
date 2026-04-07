import { PLATFORM_NAME } from '@oneflow/core';

import { ok } from '../../../src/server/api/http';

export async function GET(): Promise<Response> {
  return ok({
    name: PLATFORM_NAME,
    service: 'web-api',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
}
