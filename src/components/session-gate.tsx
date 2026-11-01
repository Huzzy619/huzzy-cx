"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useSessionStore } from "@/stores/session";

export function SessionGate({ children }: { children: React.ReactNode }) {
  const status = useSessionStore((state) => state.status);
  const restore = useSessionStore((state) => state.restore);
  const router = useRouter();

  useEffect(() => {
    void restore();
  }, [restore]);

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [router, status]);

  if (status !== "ready") {
    return (
      <div className="text-muted-foreground grid h-svh place-items-center text-sm">
        Checking your session…
      </div>
    );
  }

  return children;
}
