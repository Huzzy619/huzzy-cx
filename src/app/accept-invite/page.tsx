"use client";

import { ArrowRight, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ApiError, api, type InvitationPreview, type TokenResponse } from "@/lib/api";
import { passwordValid } from "@/lib/password";
import { roleLabel } from "@/lib/roles";
import { useSessionStore } from "@/stores/session";

export default function AcceptInvitePage() {
  const router = useRouter();
  const completeAuthentication = useSessionStore((state) => state.completeAuthentication);
  const [token, setToken] = useState("");
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const valid = passwordValid(password);

  useEffect(() => {
    const inviteToken = new URLSearchParams(window.location.search).get("token") ?? "";
    setToken(inviteToken);
    if (!inviteToken) {
      setError("This invite link is missing its token.");
      setLoading(false);
      return;
    }
    api<InvitationPreview>(`/api/v1/auth/invitations/${encodeURIComponent(inviteToken)}`)
      .then(setPreview)
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Invitation not found.");
      })
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/invitations/accept", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      router.push(await completeAuthentication(tokens));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not accept the invite.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <UserRound size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          YOU&apos;VE BEEN INVITED
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          {preview ? `Join ${preview.organisation_name}.` : "Join your workspace."}
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {preview
            ? `${preview.full_name || preview.email} is invited as a ${roleLabel(preview.role)}. Set a password to activate the account.`
            : loading
              ? "Checking the invitation…"
              : "This invitation could not be opened."}
        </p>

        {preview ? (
          <form onSubmit={submit}>
            <div className="bg-secondary/60 mb-5 grid grid-cols-2 gap-3 rounded-xl border border-border/70 p-3">
              <div>
                <b className="block text-sm">{preview.organisation_name}</b>
                <small className="text-muted-foreground text-xs">{preview.email}</small>
              </div>
              <div>
                <b className="block text-sm">{roleLabel(preview.role)}</b>
                <small className="text-muted-foreground text-xs">Your role</small>
              </div>
            </div>

            <Label htmlFor="password" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Choose a password
            </Label>
            <PasswordField id="password" value={password} onChange={setPassword} showStrength />
            {error ? <p className="text-destructive mt-3 text-xs">{error}</p> : null}
            <Button
              className="mt-5 h-11 w-full"
              size="lg"
              type="submit"
              disabled={!valid || submitting}
            >
              {submitting ? "Joining…" : "Accept and continue"} <ArrowRight size={16} />
            </Button>
          </form>
        ) : error ? (
          <p className="text-destructive text-xs">{error}</p>
        ) : null}
      </Card>
    </AuthShell>
  );
}
