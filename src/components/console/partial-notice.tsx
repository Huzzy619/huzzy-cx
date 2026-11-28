/** Says plainly when a view is built from only part of the data (CMP-23). Renders nothing when all rows are loaded. */
export function PartialNotice({ shown, total, hint }: { shown: number; total: number; hint?: string }) {
  if (total <= shown) return null;
  return (
    <p data-cy="partial-notice" role="status" className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
      Based on the latest {shown.toLocaleString()} of {total.toLocaleString()} conversations.
      {hint ? ` ${hint}` : ""}
    </p>
  );
}
