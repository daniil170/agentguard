"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GateLogo } from "@/components/gate-logo";
import { useSession } from "@/components/session-provider";

function RevealSection({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
      } ${className}`}
    >
      {children}
    </section>
  );
}

const CAPABILITIES = [
  {
    title: "Deterministic Policy Gateway",
    description:
      "Every AI agent tool call is evaluated by the backend policy engine before execution. LLMs never make security decisions.",
  },
  {
    title: "ALLOW / BLOCK / REVIEW",
    description:
      "Low-risk reads pass, destructive or exfiltration attempts are blocked, and sensitive actions pause for human review.",
  },
  {
    title: "Immutable Audit Trail",
    description:
      "Every evaluation is recorded with masked sensitive payloads, policy rule IDs, actor identity, and decision rationale.",
  },
  {
    title: "Workspace Isolation",
    description:
      "Tenant boundaries are enforced on the server via Supabase JWT claims and workspace membership checks.",
  },
  {
    title: "Dry-Run & Synthetic Data",
    description:
      "Test real-world agent scenarios safely without touching production systems, real credentials, or external side effects.",
  },
  {
    title: "Fail-Closed by Default",
    description:
      "Unknown or unverified critical operations never slip through—missing tokens return 401 and unknown actions require review.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Intercept Tool Call",
    description:
      "Your AI agent submits a structured tool-call intent (action, target, parameters) to the AgentGuard Gateway.",
  },
  {
    step: "02",
    title: "Evaluate Policy",
    description:
      "The backend validates the Supabase JWT, checks workspace scope, and runs deterministic schema-validated rules.",
  },
  {
    step: "03",
    title: "Enforce & Audit",
    description:
      "AgentGuard returns ALLOW, BLOCK, or REVIEW, logs the masked event, and surfaces human-in-the-loop approvals.",
  },
];

export default function LandingPage() {
  const { accessToken, userEmail, signOut } = useSession();
  const isAuthenticated = Boolean(accessToken);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)]"
          >
            <GateLogo className="h-5 w-5 text-[var(--system-accent)]" />
            <span>AgentGuard</span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                {userEmail && (
                  <span className="hidden sm:inline text-xs text-[var(--text-secondary)]">
                    {userEmail}
                  </span>
                )}
                <Link
                  href="/app"
                  className="inline-flex h-8 items-center rounded-md bg-[var(--primary-action)] px-3.5 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 transition-opacity"
                >
                  Open dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex h-8 items-center rounded-md border border-[var(--border)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth?mode=signin"
                  className="inline-flex h-8 items-center rounded-md border border-[var(--border)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth?mode=signup"
                  className="inline-flex h-8 items-center rounded-md bg-[var(--primary-action)] px-3.5 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 transition-opacity"
                >
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
          <div className="max-w-3xl space-y-5 ag-hero-enter">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--system-accent)]" />
              Deterministic Policy Gateway for AI Agents
            </div>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
              Stop unsafe AI agent actions before they execute.
            </h1>

            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Autonomous agents can delete records, exfiltrate secrets, or
              trigger irreversible financial actions. AgentGuard sits between
              your AI agents and real tools—enforcing deterministic{" "}
              <span className="font-medium text-[var(--text-primary)]">
                ALLOW / BLOCK / REVIEW
              </span>{" "}
              policies with full auditability.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated ? (
                <Link
                  href="/app"
                  className="inline-flex h-10 items-center rounded-md bg-[var(--primary-action)] px-5 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 transition-opacity"
                >
                  Open dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth?mode=signup"
                    className="inline-flex h-10 items-center rounded-md bg-[var(--primary-action)] px-5 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 transition-opacity"
                  >
                    Create account
                  </Link>
                  <Link
                    href="/auth?mode=signin"
                    className="inline-flex h-10 items-center rounded-md border border-[var(--border)] bg-[var(--bg-card)] px-5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    Sign in
                  </Link>
                </>
              )}
              <Link
                href="/playground"
                className="inline-flex h-10 items-center rounded-md px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Explore Playground →
              </Link>
            </div>
          </div>

          {/* Animated Policy Flow */}
          <div className="mt-12 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-6 ag-hero-enter-delay">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-3 md:w-56">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  1. Agent Intent
                </p>
                <p className="mt-1 font-mono text-xs text-[var(--text-primary)]">
                  drop_table(&quot;users&quot;)
                </p>
              </div>

              <div className="hidden md:flex items-center text-[var(--system-accent)] ag-flow-pulse">
                <span className="h-px w-10 bg-current" />
                <span className="ml-1 text-xs">→</span>
              </div>

              <div className="rounded-md border border-[var(--system-accent)]/40 bg-[var(--bg-canvas)] px-4 py-3 md:w-64">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--system-accent)]">
                  2. Policy Gateway
                </p>
                <p className="mt-1 text-xs text-[var(--text-primary)]">
                  JWT verified · Workspace isolated · Deterministic rules
                </p>
              </div>

              <div className="hidden md:flex items-center text-[var(--system-accent)] ag-flow-pulse">
                <span className="h-px w-10 bg-current" />
                <span className="ml-1 text-xs">→</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center rounded border border-[var(--decision-allow)]/40 bg-[var(--decision-allow)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--decision-allow)]">
                  ALLOW
                </span>
                <span className="inline-flex items-center rounded border border-[var(--decision-block)]/40 bg-[var(--decision-block)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--decision-block)]">
                  BLOCK
                </span>
                <span className="inline-flex items-center rounded border border-[var(--decision-review)]/40 bg-[var(--decision-review)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--decision-review)]">
                  REVIEW
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <RevealSection className="border-t border-[var(--border)] bg-[var(--bg-card)]/40">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Built for deterministic agent security
              </h2>
              <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
                Every request is authenticated, evaluated on the server, and
                logged in dry-run mode using synthetic data.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-5 transition-colors hover:border-[var(--system-accent)]/50"
                >
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>

        {/* How it works */}
        <RevealSection className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              How it works
            </h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-5"
                >
                  <span className="font-mono text-xs font-semibold text-[var(--system-accent)]">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg-card)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>AgentGuard — Deterministic Policy Gateway (Dry-Run & Synthetic Data)</p>
          <div className="flex items-center gap-4">
            <Link href="/auth?mode=signin" className="hover:text-[var(--text-primary)]">
              Sign in
            </Link>
            <Link href="/auth?mode=signup" className="hover:text-[var(--text-primary)]">
              Create account
            </Link>
            <Link href="/app" className="hover:text-[var(--text-primary)]">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
