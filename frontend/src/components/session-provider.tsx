"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { getAuthBoundaryStatus, type AuthBoundaryStatus } from "@/lib/auth";

interface SessionContextValue {
  accessToken: string;
  setAccessToken: (token: string) => void;
  authBoundary: AuthBoundaryStatus;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState("");
  const authBoundary = getAuthBoundaryStatus();

  return (
    <SessionContext.Provider
      value={{ accessToken, setAccessToken, authBoundary }}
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
