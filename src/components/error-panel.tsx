"use client";

import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** Shared fallback for route error boundaries. Keeps the shell visible when used inside /app. */
export function ErrorPanel({
  error,
  retry,
  homeHref = "/",
  homeLabel = "Go home",
  fullScreen = false,
}: {
  error: Error & { digest?: string };
  retry: () => void;
  homeHref?: string;
  homeLabel?: string;
  fullScreen?: boolean;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className={
        fullScreen
          ? "grid min-h-svh place-items-center px-6"
          : "grid min-h-[50vh] place-items-center px-6 py-16"
      }
    >
      <div className="max-w-md space-y-4 text-center">
        <p className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
          Something went wrong
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">This page couldn’t load.</h1>
        <p className="text-muted-foreground text-sm">
          The rest of the console is fine. Try again, or head back and pick up where you left off.
          If it keeps happening, share the reference below with support.
        </p>
        {error.digest ? (
          <p className="text-muted-foreground font-mono text-xs">Reference: {error.digest}</p>
        ) : null}
        <div className="flex justify-center gap-2">
          <Button onClick={() => retry()}>
            <RefreshCw /> Try again
          </Button>
          <Button variant="outline" asChild>
            <Link href={homeHref}>{homeLabel}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
