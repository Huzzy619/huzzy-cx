"use client";

import { ErrorPanel } from "@/components/error-panel";

/** Console-level boundary: the sidebar/header stay mounted, only the page body is replaced. */
export default function ConsoleError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorPanel error={error} retry={retry} homeHref="/app" homeLabel="Back to overview" />;
}
