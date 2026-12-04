"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { getAuthBoundaryStatus, type AuthBoundaryStatus } from "@/lib/auth";

interface SessionContextValue {
  accessToken: string;
  setAccessToken: (token: string) => void;
  authBoundary: AuthBoundaryStatus;
  authPopoverOpen: boolean;
  setAuthPopoverOpen: (open: boolean) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState("");
  const [authPopoverOpen, setAuthPopoverOpen] = useState(false);
  const authBoundary = getAuthBoundaryStatus();

  return (
    <SessionContext.Provider
      value={{
        accessToken,
        setAccessToken,
        authBoundary,
        authPopoverOpen,
        setAuthPopoverOpen,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return ctx;
}
