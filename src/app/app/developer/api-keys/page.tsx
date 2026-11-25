"use client";

import { Check, Copy, KeyRound, Plus, ShieldAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PlanGate } from "@/components/console/plan-gate";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type ApiKey,
  type ApiKeyEnvironment,
  type ApiScope,
  createApiKey,
  errorText,
  isPlanGated,
  listApiKeys,
  listApiScopes,
  relativeTime,
  revokeApiKey,
} from "@/lib/developer";
import { cn } from "@/lib/utils";

const DEFAULT_SCOPES = ["interactions:read"];

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [catalog, setCatalog] = useState<ApiScope[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState<ApiKeyEnvironment>("live");
  const [scopes, setScopes] = useState<string[]>(DEFAULT_SCOPES);
  const [secret, setSecret] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState("");
  const [revoke, setRevoke] = useState<ApiKey | null>(null);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    try {
      const [rows, scopeCatalog] = await Promise.all([listApiKeys(), listApiScopes()]);
      setKeys(rows);
      setCatalog(scopeCatalog);
      setError("");
    } catch (err) {
      setError(errorText(err, "Could not load API keys."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function toggleScope(scope: string) {
    setScopes((current) => {
      if (current.includes(scope)) {
        // Keep at least one scope so Create stays valid and default chips
        // are not accidentally cleared when "selecting all".
        if (current.length === 1) return current;
        return current.filter((item) => item !== scope);
      }
      return [...current, scope];
    });
  }

  async function createKey() {
    setSaving(true);
    setCreateError("");
    try {
      const created = await createApiKey({ name: name.trim(), scopes, environment });
      const { secret: plaintext, ...key } = created;
      setKeys((current) => [key, ...current]);
      setSecret(plaintext);
      setToast("API key created. Copy the secret now.");
    } catch (err) {
      setCreateError(errorText(err, "Could not create the key."));
    } finally {
      setSaving(false);
    }
  }

  function resetCreate() {
    setCreateOpen(false);
    setName("");
    setScopes(DEFAULT_SCOPES);
    setEnvironment("live");
    setSecret(null);
    setCreateError("");
  }

  async function confirmRevoke() {
    if (!revoke) return;
    try {
      const updated = await revokeApiKey(revoke.id);
      setKeys((current) => current.map((key) => (key.id === updated.id ? updated : key)));
      setToast("Key revoked.");
    } catch (err) {
      setToast(errorText(err, "Could not revoke the key."));
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="API keys"
        description="Authenticate server-to-server requests. Secrets are shown once."
        actions={
          <Button onClick={() => setCreateOpen(true)} disabled={isPlanGated(error)}>
            <Plus size={14} /> Create key
          </Button>
        }
      />

      {isPlanGated(error) ? (
        <PlanGate
          title="API keys aren’t available on your current plan"
          description="Your workspace’s plan doesn’t currently include the Developer API. Compare plans to see what’s included."
          ctaLabel="See plans"
        />
      ) : null}

      <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
        <ShieldAlert size={14} className="mt-0.5 shrink-0" />
        Never embed API keys in client code. Use scoped, server-side keys only. Each key is
        rate limited; over-limit requests receive 429 with a Retry-After header.
      </div>

      {error && !isPlanGated(error) ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="divide-y p-0">
          {loading ? (
            <p className="text-muted-foreground px-4 py-6 text-sm">Loading API keys…</p>
          ) : keys.length === 0 ? (
            <p className="text-muted-foreground px-4 py-6 text-sm">
              {isPlanGated(error)
                ? "Keys you create will be listed here once the Developer API is enabled."
                : "No API keys yet. Create one to call the public API."}
            </p>
          ) : (
            keys.map((key) => (
              <div
                key={key.id}
                className="flex flex-wrap items-start gap-3 px-4 py-4 sm:flex-nowrap"
              >
                <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
                  <KeyRound size={15} />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{key.name}</span>
                    <Badge
                      variant="outline"
                      className={
                        key.environment === "live"
                          ? "border-brand/40 bg-brand/10 text-brand"
                          : "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300"
                      }
                    >
                      {key.environment === "live" ? "Live" : "Test"}
                    </Badge>
                    {!key.is_active ? <Badge variant="secondary">Revoked</Badge> : null}
                  </div>
                  <code className="bg-muted block w-fit rounded-md px-2 py-0.5 font-mono text-xs">
                    {key.key_prefix}_••••••••••••••••
                  </code>
                  <div className="flex flex-wrap gap-1">
                    {key.scopes.map((scope) => (
                      <Badge
                        key={scope}
                        variant="secondary"
                        className="rounded-md font-mono text-[10px]"
                      >
                        {scope}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Created {relativeTime(key.created_at)} · Last used{" "}
                    {relativeTime(key.last_used_at)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!key.is_active}
                  onClick={() => setRevoke(key)}
                >
                  {key.is_active ? "Revoke" : "—"}
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open) resetCreate();
          else setCreateOpen(true);
        }}
      >
        <DialogContent>
          {secret ? (
            <>
              <DialogHeader>
                <span className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 mb-1 grid size-10 place-items-center rounded-xl">
                  <Check size={19} />
                </span>
                <p className="text-muted-foreground text-[11px] font-semibold tracking-wide">
                  KEY CREATED
                </p>
                <DialogTitle>Copy your secret now</DialogTitle>
                <DialogDescription>
                  This is the only time the full secret is shown. Store it in a secret manager.
                </DialogDescription>
              </DialogHeader>
              <div className="bg-muted flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2">
                <code className="min-w-0 flex-1 break-all font-mono text-xs">{secret}</code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard?.writeText(secret);
                    setToast("Secret copied to clipboard.");
                  }}
                >
                  <Copy size={14} /> Copy
                </Button>
              </div>
              <DialogFooter>
                <Button onClick={resetCreate}>Done</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <span className="bg-brand/10 text-brand mb-1 grid size-10 place-items-center rounded-xl">
                  <KeyRound size={19} />
                </span>
                <p className="text-muted-foreground text-[11px] font-semibold tracking-wide">
                  NEW API KEY
                </p>
                <DialogTitle>Create an API key</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="key-name">Name</Label>
                  <Input
                    id="key-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. CRM sync"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Environment</Label>
                  <div className="flex gap-2">
                    {(["live", "test"] as const).map((env) => (
                      <Button
                        key={env}
                        type="button"
                        size="sm"
                        variant={environment === env ? "default" : "outline"}
                        onClick={() => setEnvironment(env)}
                      >
                        {env === "live" ? "Live" : "Test"}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Scopes</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {catalog.map((scope) => {
                      const active = scopes.includes(scope.name);
                      return (
                        <button
                          key={scope.name}
                          type="button"
                          title={scope.description}
                          onClick={() => toggleScope(scope.name)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
                            active
                              ? "border-brand/40 bg-brand/10 text-brand"
                              : "text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {active ? <Check size={11} /> : null} {scope.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {createError ? <p className="text-sm text-red-600">{createError}</p> : null}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={resetCreate}>
                  Cancel
                </Button>
                <Button
                  disabled={!name.trim() || scopes.length === 0 || saving}
                  onClick={() => void createKey()}
                >
                  {saving ? "Creating…" : "Create key"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!revoke}
        destructive
        title={`Revoke “${revoke?.name}”?`}
        description={revoke?.key_prefix ?? ""}
        consequence="Applications using this key will start receiving 401 Unauthorized. This cannot be undone."
        confirmLabel="Revoke key"
        onConfirm={() => void confirmRevoke()}
        onClose={() => setRevoke(null)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
