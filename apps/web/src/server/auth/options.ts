import { PrismaAdapter } from '@auth/prisma-adapter';
import type { Prisma } from '@oneflow/db';
import { db } from '@oneflow/db';
import type { NextAuthOptions } from 'next-auth';
import GitHubProvider from 'next-auth/providers/github';

import { getAuthEnvironment } from './env';

type GitHubProfile = {
  avatar_url?: string;
  name?: string | null;
};

export function getAuthOptions(): NextAuthOptions {
  const authEnvironment = getAuthEnvironment();

  return {
    adapter: PrismaAdapter(db),
    secret: authEnvironment.AUTH_SECRET,
    session: {
      strategy: 'database',
    },
    providers: [
      GitHubProvider({
        clientId: authEnvironment.AUTH_GITHUB_ID,
        clientSecret: authEnvironment.AUTH_GITHUB_SECRET,
      }),
    ],
    callbacks: {
      async signIn({ user }) {
        return Boolean(user.email);
      },
      async session({ session, user }) {
        if (session.user) {
          session.user.id = user.id;
          session.user.role = user.role;
          session.user.image = user.image ?? session.user.image;
        }

        return session;
      },
    },
    events: {
      async signIn({ user, profile }) {
        if (!user.id) {
          return;
        }

        const providerProfile = profile as GitHubProfile | undefined;
        const updateData: Prisma.UserUpdateInput = {
          name: user.name ?? providerProfile?.name ?? null,
          image: user.image ?? providerProfile?.avatar_url ?? null,
          ...(user.email && !user.emailVerified ? { emailVerified: new Date() } : {}),
        };

        await db.user.update({
          where: {
            id: user.id,
          },
          data: updateData,
        });
      },
    },
  };
}
