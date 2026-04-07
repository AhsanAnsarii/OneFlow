import { PLATFORM_NAME } from '@oneflow/core';

import { getCurrentUser } from '../src/server/auth/session';

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl rounded-3xl border border-black/5 bg-white/80 p-10 shadow-[0_24px_80px_rgba(31,41,55,0.08)] backdrop-blur">
        <p className="text-sm font-medium uppercase tracking-[0.3em] text-accent">
          System Health
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink">
          {PLATFORM_NAME}
        </h1>
        <p className="mt-4 text-base leading-7 text-ink/80">
          Monorepo foundation is ready. Web and worker applications are wired to
          shared packages and prepared for backend-first feature development.
        </p>
        <div className="mt-8 inline-flex items-center rounded-full bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700">
          Status: healthy
        </div>
        <div className="mt-8 rounded-2xl border border-black/5 bg-slate-50 p-6">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">
            Account Access
          </p>
          <h2 className="mt-3 text-xl font-semibold text-ink">
            {user ? `Signed in as ${user.email ?? user.name ?? 'account user'}` : 'Guest mode'}
          </h2>
          <p className="mt-3 text-sm leading-6 text-ink/75">
            {user
              ? 'Authenticated job history is now scoped to your account, while direct job lookups remain compatible with guest-created jobs.'
              : 'Resolve and job creation flows remain guest-friendly. Sign in with GitHub when you want account-scoped job history.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {user ? (
              <>
                <a
                  className="inline-flex items-center rounded-full bg-ink px-4 py-2 text-sm font-medium text-white"
                  href="/api/jobs"
                >
                  View job history JSON
                </a>
                <a
                  className="inline-flex items-center rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-ink"
                  href="/api/auth/signout?callbackUrl=/"
                >
                  Sign out
                </a>
              </>
            ) : (
              <a
                className="inline-flex items-center rounded-full bg-ink px-4 py-2 text-sm font-medium text-white"
                href="/api/auth/signin/github?callbackUrl=/"
              >
                Sign in with GitHub
              </a>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
