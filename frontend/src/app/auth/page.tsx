"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { GateLogo } from "@/components/gate-logo";
import { useSession } from "@/components/session-provider";

type AuthMode = "signin" | "signup";

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    accessToken,
    userEmail,
    authLoading,
    authError,
    authBoundary,
    signIn,
    signUp,
    signOut,
  } = useSession();

  const [modeOverride, setModeOverride] = useState<AuthMode | null>(null);
  const mode: AuthMode =
    modeOverride ??
    (searchParams.get("mode") === "signup" ? "signup" : "signin");
  const setMode = (next: AuthMode) => setModeOverride(next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null,
  );



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmationMessage(null);

    if (mode === "signin") {
      const ok = await signIn(email, password);
      if (ok) {
        router.push("/app");
      }
      return;
    }

    const result = await signUp(email, password);
    if (result.ok) {
      if (result.needsConfirmation) {
        setConfirmationMessage(
          "Account created. Check your email to confirm your address, then sign in.",
        );
      } else {
        router.push("/app");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--bg-card)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)] hover:opacity-85 transition-opacity"
          >
            <GateLogo className="h-5 w-5 text-[var(--system-accent)]" />
            <span>AgentGuard</span>
          </Link>
          <Link
            href="/app"
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            Open dashboard →
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-5">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-tight">
              {mode === "signin"
                ? "Sign in to AgentGuard"
                : "Create an AgentGuard account"}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Authenticate with Supabase Auth to receive a session Bearer JWT
              for the policy gateway.
            </p>
          </div>

          {!authBoundary.configured && (
            <div className="rounded-md border border-[var(--decision-review)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
              {authBoundary.message}
            </div>
          )}

          {accessToken ? (
            <div className="space-y-4">
              <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs">
                <p className="font-medium text-[var(--text-primary)]">
                  Active session
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  {userEmail
                    ? `Signed in as ${userEmail}`
                    : "Bearer JWT attached"}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/app"
                  className="flex-1 inline-flex h-9 items-center justify-center rounded-md bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 transition-opacity"
                >
                  Open dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="h-9 rounded-md border border-[var(--border)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setConfirmationMessage(null);
                  }}
                  className={`h-7 rounded font-medium transition-colors ${
                    mode === "signin"
                      ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setConfirmationMessage(null);
                  }}
                  className={`h-7 rounded font-medium transition-colors ${
                    mode === "signup"
                      ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                    className="w-full h-9 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={
                      mode === "signin" ? "current-password" : "new-password"
                    }
                    className="w-full h-9 rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                  />
                </div>

                {authError && (
                  <p
                    role="alert"
                    className="text-xs text-[var(--decision-block)]"
                  >
                    {authError}
                  </p>
                )}

                {confirmationMessage && (
                  <p
                    role="status"
                    className="text-xs text-[var(--decision-allow)]"
                  >
                    {confirmationMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading || !authBoundary.configured}
                  className="w-full h-9 rounded-md bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 disabled:opacity-50 transition-opacity focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                >
                  {authLoading
                    ? mode === "signin"
                      ? "Signing in..."
                      : "Creating account..."
                    : mode === "signin"
                      ? "Sign in"
                      : "Create account"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <AuthPageContent />
    </Suspense>
  );
}
