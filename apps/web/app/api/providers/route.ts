import { listProviders } from '../../../src/server/services/providers-service';
import { ok } from '../../../src/server/api/http';

export async function GET(): Promise<Response> {
  const providers = await listProviders();

  return ok({
    providers,
  });
}
