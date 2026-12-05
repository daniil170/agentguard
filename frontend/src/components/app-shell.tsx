"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { GateLogo } from "@/components/gate-logo";
import { useSession } from "@/components/session-provider";
import { useTheme, type ThemePreference } from "@/components/theme-provider";

const SIDEBAR_STORAGE_KEY = "agentguard-sidebar-collapsed";
const SIDEBAR_EVENT = "agentguard-sidebar-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

function NavIcon({ href }: { href: string }) {
  switch (href) {
    case "/app":
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <rect x="9" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "/playground":
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
          <polygon points="4,3 13,8 4,13" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case "/policies":
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M8 2L13 4V8C13 11.2 10.9 13.4 8 14.5C5.1 13.4 3 11.2 3 8V4L8 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case "/live-monitor":
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
          <polyline points="1.5,8.5 4.5,8.5 6.5,4 9.5,12 11.5,8.5 14.5,8.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
          <line x1="3" y1="4" x2="13" y2="4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="3" y1="12" x2="10" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
}

const NAV_ITEMS = [
  { href: "/app", label: "Overview" },
  { href: "/playground", label: "Playground" },
  { href: "/policies", label: "Policies" },
  { href: "/live-monitor", label: "Live Monitor" },
  { href: "/audit-logs", label: "Audit Logs" },
] as const;

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const {
    accessToken,
    setAccessToken,
    userEmail,
    authLoading,
    authError,
    signIn,
    signOut,
    authBoundary,
    authPopoverOpen,
    setAuthPopoverOpen,
  } = useSession();
  const { theme, setTheme } = useTheme();

  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );

  const [tokenInput, setTokenInput] = useState(accessToken);
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [workspace, setWorkspace] = useState("demo-workspace");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const isDevDemoMode = process.env.NEXT_PUBLIC_ALLOW_DEMO_MODE === "true";
  const isConnected = Boolean(accessToken) || isDevDemoMode;
  const currentPageLabel =
    NAV_ITEMS.find((item) => item.href === pathname)?.label ?? "Workspace";

  function toggleSidebar() {
    const next = !collapsed;
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }

  useEffect(() => {
    if (!authPopoverOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAuthPopoverOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authPopoverOpen, setAuthPopoverOpen]);

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Desktop Collapsible Sidebar */}
      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={`hidden md:flex shrink-0 border-r border-[var(--border)] bg-[var(--bg-sidebar)] flex-col transition-[width] duration-200 ease-in-out ${
          collapsed ? "w-16" : "w-56"
        }`}
      >
        <div
          className={`py-4 border-b border-[var(--border)] ${
            collapsed ? "px-3 flex flex-col items-center gap-3" : "px-4"
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <Link
              href="/"
              title="AgentGuard"
              aria-label="AgentGuard"
              className={`flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--system-accent)] rounded ${
                collapsed ? "mx-auto" : ""
              }`}
            >
              <GateLogo className="h-6 w-6 text-[var(--text-primary)] shrink-0" />
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight text-[var(--text-primary)] truncate">
                    AgentGuard
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    Tool-call gateway
                  </p>
                </div>
              )}
            </Link>

            {!collapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                aria-expanded="true"
                title="Collapse sidebar"
                className="h-7 w-7 inline-flex items-center justify-center rounded border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
              >
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              aria-expanded="false"
              title="Expand sidebar"
              className="h-7 w-7 inline-flex items-center justify-center rounded border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
            >
              <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}

          {!collapsed && (
            <div className="mt-3.5">
              <label htmlFor="workspace-switcher" className="sr-only">
                Workspace and environment
              </label>
              <select
                id="workspace-switcher"
                value={workspace}
                onChange={(e) => setWorkspace(e.target.value)}
                className="w-full h-8 rounded border border-[var(--border)] bg-[var(--bg-card)] px-2 text-[11px] font-mono text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
              >
                <option value="demo-workspace">demo-workspace · sandbox</option>
              </select>
            </div>
          )}
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
                className={`group relative flex items-center rounded-r py-2 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--system-accent)] ${
                  collapsed ? "justify-center px-2" : "gap-2.5 px-3"
                } ${
                  isActive
                    ? "border-l-2 border-[var(--system-accent)] bg-[var(--bg-subtle)] text-[var(--text-primary)] font-medium"
                    : "border-l-2 border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                <NavIcon href={item.href} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {collapsed && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full ml-2 z-50 whitespace-nowrap rounded border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1 text-xs text-[var(--text-primary)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="px-4 py-3 border-t border-[var(--border)] text-[11px] text-[var(--text-secondary)]">
            <p>Dry-run · Non-executing</p>
            <p className="mt-0.5">Demo uses synthetic data.</p>
          </div>
        )}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-60 bg-[var(--bg-sidebar)] border-r border-[var(--border)] flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <GateLogo className="h-5 w-5 text-[var(--text-primary)]" />
                <span className="text-sm font-semibold">AgentGuard</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                ✕
              </button>
            </div>
            <nav className="mt-3 space-y-1" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm ${
                      isActive
                        ? "border-l-2 border-[var(--system-accent)] bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <NavIcon href={item.href} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="relative border-b border-[var(--border)] bg-[var(--bg-card)] px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden rounded border border-[var(--border)] px-2 py-1 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Menu
            </button>
            <div className="flex items-center gap-2 text-[var(--text-secondary)] truncate">
              <span className="font-medium text-[var(--text-primary)]">
                AgentGuard
              </span>
              <span aria-hidden="true">/</span>
              <span>{currentPageLabel}</span>
            </div>
            <span className="hidden lg:inline border-l border-[var(--border)] pl-3 text-[var(--text-secondary)]">
              Demo uses synthetic data. Do not enter secrets.
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {isDevDemoMode && (
              <span className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--system-accent)]">
                Development demo mode
              </span>
            )}

            {/* Theme switcher */}
            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex rounded border border-[var(--border)] bg-[var(--bg-canvas)] p-0.5"
            >
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(opt.value)}
                    className={`rounded px-2 py-0.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--system-accent)] ${
                      active
                        ? "bg-[var(--bg-card)] text-[var(--text-primary)] font-medium shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Compact Auth status button & Popover */}
            <div className="relative" ref={popoverRef}>
              <button
                type="button"
                aria-expanded={authPopoverOpen}
                aria-haspopup="dialog"
                onClick={() => setAuthPopoverOpen(!authPopoverOpen)}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: isConnected
                      ? "var(--decision-allow)"
                      : "var(--decision-review)",
                  }}
                />
                <span>
                  {accessToken
                    ? "Auth: Connected"
                    : isDevDemoMode
                      ? "Auth: Dev Demo"
                      : "Auth: Missing · Demo"}
                </span>
              </button>

              {authPopoverOpen && (
                <div
                  role="dialog"
                  aria-label="Authentication Boundary"
                  className="absolute right-0 mt-2 w-80 z-50 rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-lg space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        Authentication Boundary
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {authBoundary.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close authentication popover"
                      onClick={() => setAuthPopoverOpen(false)}
                      className="rounded px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      ✕
                    </button>
                  </div>

                  {authBoundary.configured && (
                    <div className="space-y-2 border-b border-[var(--border)] pb-3">
                      {userEmail ? (
                        <div className="space-y-2">
                          <p className="text-[11px] text-[var(--text-primary)]">
                            Signed in as{" "}
                            <span className="font-semibold">{userEmail}</span>
                          </p>
                          <button
                            type="button"
                            onClick={async () => {
                              await signOut();
                              setTokenInput("");
                            }}
                            className="w-full h-8 rounded border border-[var(--border)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                          >
                            Sign out
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const ok = await signIn(emailInput, passwordInput);
                            if (ok) {
                              setPasswordInput("");
                              setAuthPopoverOpen(false);
                            }
                          }}
                          className="space-y-2"
                        >
                          <label
                            htmlFor="supabase-email-input"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Demo User Email
                          </label>
                          <input
                            id="supabase-email-input"
                            type="email"
                            required
                            value={emailInput}
                            onChange={(e) => setEmailInput(e.target.value)}
                            placeholder="demo@agentguard.dev"
                            autoComplete="email"
                            className="w-full h-8 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                          />
                          <label
                            htmlFor="supabase-password-input"
                            className="block text-[11px] font-medium text-[var(--text-secondary)]"
                          >
                            Password
                          </label>
                          <input
                            id="supabase-password-input"
                            type="password"
                            required
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="current-password"
                            className="w-full h-8 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                          />
                          {authError && (
                            <p
                              role="alert"
                              className="text-[11px] text-[var(--decision-block)]"
                            >
                              {authError}
                            </p>
                          )}
                          <button
                            type="submit"
                            disabled={authLoading}
                            className="w-full h-8 rounded bg-[var(--primary-action)] px-3 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                          >
                            {authLoading ? "Signing in..." : "Sign in"}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setAccessToken(tokenInput);
                      setAuthPopoverOpen(false);
                    }}
                    className="space-y-2"
                  >
                    <label
                      htmlFor="bearer-token-input"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Session Bearer JWT (stored in memory only)
                    </label>
                    <input
                      id="bearer-token-input"
                      type="password"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="Paste JWT if available"
                      autoComplete="off"
                      className="w-full h-9 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                    />
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Never saved to disk or logged. Clearing resets session
                      state.
                    </p>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        className="flex-1 h-8 rounded bg-[var(--primary-action)] px-3 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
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
                          className="h-8 rounded border border-[var(--border)] px-3 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-7 max-w-6xl w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
