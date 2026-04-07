import { getServerSession } from 'next-auth';

import { getAuthOptions } from './options';

export async function getCurrentSession() {
  try {
    return await getServerSession(getAuthOptions());
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const session = await getCurrentSession();

  return session?.user ?? null;
}
