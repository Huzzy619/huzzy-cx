"use client";

import { useCallback, useEffect, useState } from "react";

import { apiUrl, getAccessToken, tenantApi, tenantPath } from "@/lib/api";

/** One importer column, served by the API so the template, mapping and form share a definition. */
export type AudienceColumn = { key: string; label: string; required: boolean; hint: string; example: string };
type ColumnsBody = { columns: AudienceColumn[]; example_marker: string; file_name: string };

export function useAudienceColumns() {
  const [body, setBody] = useState<ColumnsBody | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError("");
    tenantApi<ColumnsBody>("/campaigns/audience-template")
      .then((row) => !cancelled && setBody(row))
      .catch(() => !cancelled && setError("Could not load the list of columns."));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { columns: body?.columns ?? null, fileName: body?.file_name ?? "audience-template.csv", error, retry };
}

/** Save the importer's CSV template (headings + one example row the importer skips). */
export async function downloadAudienceTemplate(fileName: string) {
  const response = await fetch(apiUrl(tenantPath("/campaigns/audience-template.csv")), {
    headers: { Authorization: `Bearer ${getAccessToken() ?? ""}` },
  });
  if (!response.ok) throw new Error(`template ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
