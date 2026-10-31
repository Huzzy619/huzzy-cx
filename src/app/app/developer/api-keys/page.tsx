"use client";

import { Check, Copy, KeyRound, Plus, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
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
import { apiKeys as seedKeys, availableScopes, type ApiKey } from "@/lib/developer-data";
import { cn } from "@/lib/utils";

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>(seedKeys);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState<ApiKey["environment"]>("Live");
  const [scopes, setScopes] = useState<string[]>(["interactions:read"]);
  const [secret, setSecret] = useState<string | null>(null);
  const [revoke, setRevoke] = useState<ApiKey | null>(null);
  const [toast, setToast] = useState("");

  function toggleScope(scope: string) {
    setScopes((current) =>
      current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope],
    );
  }

  function createKey() {
    const prefix = environment === "Live" ? "kx_live_" : "kx_test_";
    const generated = `${prefix}${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 14)}`;
    const key: ApiKey = {
      id: `key-${Date.now()}`,
      name: name || "Untitled key",
      prefix: generated.slice(0, 12),
      scopes: [...scopes],
      environment,
      created: "Just now",
      lastUsed: "Never",
      status: "Active",
    };
    setKeys((current) => [key, ...current]);
    setSecret(generated);
    setToast("API key created. Copy the secret now.");
  }

  function resetCreate() {
    setCreateOpen(false);
    setName("");
    setScopes(["interactions:read"]);
    setEnvironment("Live");
    setSecret(null);
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="API keys"
        description="Authenticate server-to-server requests. Secrets are shown once."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> Create key
          </Button>
        }
      />

      <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
        <ShieldAlert size={14} className="mt-0.5 shrink-0" />
        Keys are illustrative. Never embed real secrets in client code — use scoped, server-side keys
        only.
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="divide-y p-0">
          {keys.map((key) => (
            <div key={key.id} className="flex flex-wrap items-start gap-3 px-4 py-4 sm:flex-nowrap">
              <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
                <KeyRound size={15} />
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{key.name}</span>
                  <Badge
                    variant="outline"
                    className={
                      key.environment === "Live"
                        ? "border-brand/40 bg-brand/10 text-brand"
                        : "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300"
                    }
                  >
                    {key.environment}
                  </Badge>
                  {key.status === "Revoked" ? (
                    <Badge variant="secondary">Revoked</Badge>
                  ) : null}
                </div>
                <code className="bg-muted block w-fit rounded-md px-2 py-0.5 font-mono text-xs">
                  {key.prefix}••••••••••••••••
                </code>
                <div className="flex flex-wrap gap-1">
                  {key.scopes.map((scope) => (
                    <Badge key={scope} variant="secondary" className="rounded-md font-mono text-[10px]">
                      {scope}
                    </Badge>
                  ))}
                </div>
                <p className="text-muted-foreground text-xs">
                  Created {key.created} · Last used {key.lastUsed}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={key.status === "Revoked"}
                onClick={() => setRevoke(key)}
              >
                {key.status === "Revoked" ? "—" : "Revoke"}
              </Button>
            </div>
          ))}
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
                    navigator.clipboard?.writeText(secret);
                    setToast("Secret copied to clipboard.");
                  }}
                >
                  <Copy size={14} /> Copy
                </Button>
              </div>
              <DialogFooter>
                <Button onClick={resetCreate}>Done</Button>
              </DialogFooter>
              <p className="text-muted-foreground text-center text-[11px]">
                Preview only — this secret is not registered anywhere.
              </p>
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
                    placeholder="e.g. Payments service"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Environment</Label>
                  <div className="flex gap-2">
                    {(["Live", "Test"] as const).map((env) => (
                      <Button
                        key={env}
                        type="button"
                        size="sm"
                        variant={environment === env ? "default" : "outline"}
                        onClick={() => setEnvironment(env)}
                      >
                        {env}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Scopes</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableScopes.map((scope) => {
                      const active = scopes.includes(scope);
                      return (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => toggleScope(scope)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
                            active
                              ? "border-brand/40 bg-brand/10 text-brand"
                              : "text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {active ? <Check size={11} /> : null} {scope}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={resetCreate}>
                  Cancel
                </Button>
                <Button disabled={!name || scopes.length === 0} onClick={createKey}>
                  Create key
                </Button>
              </DialogFooter>
              <p className="text-muted-foreground text-center text-[11px]">
                Preview only — no key is registered.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!revoke}
        destructive
        title={`Revoke “${revoke?.name}”?`}
        description={revoke?.prefix ?? ""}
        consequence="Applications using this key will start receiving 401 Unauthorized. This cannot be undone."
        confirmLabel="Revoke key"
        onConfirm={() => {
          setKeys((current) =>
            current.map((key) =>
              key.id === revoke?.id ? { ...key, status: "Revoked" } : key,
            ),
          );
          setToast("Key revoked in this preview.");
        }}
        onClose={() => setRevoke(null)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
