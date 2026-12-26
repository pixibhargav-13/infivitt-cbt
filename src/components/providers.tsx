"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { Toaster } from "./toast";
import { IssuedPasswordDialog } from "./account-password";
import { LogoMark } from "./logo";

export function Splash() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-3">
        <LogoMark className="h-12 w-12 animate-pulse" />
        <p className="text-sm text-muted">Loading Infivitt CBT…</p>
      </div>
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Restore the signed-in session (if any) and load its data from the API.
    useStore.getState().bootstrap().finally(() => setReady(true));
  }, []);
  if (!ready) return <Splash />;
  return (
    <>
      {children}
      <IssuedPasswordDialog />
      <Toaster />
    </>
  );
}
