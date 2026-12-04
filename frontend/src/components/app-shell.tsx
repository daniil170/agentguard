"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useSession } from "@/components/session-provider";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/playground", label: "Playground" },
  { href: "/policies", label: "Policies" },
  { href: "/live-monitor", label: "Live Monitor" },
  { href: "/audit-logs", label: "Audit Logs" },
] as const;

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const { accessToken, setAccessToken, authBoundary } = useSession();
  const [tokenInput, setTokenInput] = useState(accessToken);
  const isDevDemoMode = process.env.NEXT_PUBLIC_ALLOW_DEMO_MODE === "true";

  return (
    <div className="min-h-screen flex bg-[#0B0F17] text-slate-100">
      <aside className="w-64 shrink-0 border-r border-slate-800/80 bg-[#111622] flex flex-col">
        <div className="px-6 py-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-cyan-500/15 border border-cyan-400/40 text-xs font-bold text-cyan-300">
              AG
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-100">
                AgentGuard
              </p>
              <p className="text-xs text-slate-400">Tool-Call Gateway</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-200 border border-cyan-500/40"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3 text-xs">
          <div>
            <p className="font-semibold text-slate-200">Auth Boundary</p>
            <p className="mt-1 text-slate-400">
              {authBoundary.configured
                ? "Supabase Auth configured"
                : "Supabase env not configured"}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAccessToken(tokenInput);
            }}
            className="space-y-1.5"
          >
            <label
              htmlFor="bearer-token-input"
              className="block text-[11px] font-medium text-slate-400"
            >
              Session Bearer Token (memory only)
            </label>
            <input
              id="bearer-token-input"
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste JWT if available"
              autoComplete="off"
              className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus-visible:outline-2 focus-visible:outline-cyan-400"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                className="flex-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                Apply
              </button>
              {accessToken && (
                <button
                  type="button"
                  onClick={() => {
                    setTokenInput("");
                    setAccessToken("");
                  }}
                  className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-slate-800/80 bg-[#111622] px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              AgentGuard Security Gateway
            </span>
            <span className="text-xs font-medium text-amber-300 border-l border-slate-700 pl-4">
              Demo uses synthetic data. Do not enter secrets.
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {isDevDemoMode && (
              <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 font-medium text-cyan-300">
                Development demo mode
              </span>
            )}
            <span className="text-slate-400 font-mono">
              Dry-run / Non-executing
            </span>
          </div>
        </header>
        <main className="flex-1 p-8 max-w-6xl w-full">{children}</main>
      </div>
    </div>
  );
}
