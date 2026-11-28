"use client";

import { formatDate, humanize } from "@/lib/format";
import { Check, Copy, Mail, Shield, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PlanGate } from "@/components/console/plan-gate";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, tenantApi, tenantPage, type MembershipRecord } from "@/lib/api";
import { initialsFor, INVITE_ROLES, roleLabel } from "@/lib/roles";
import { rolePermissions } from "@/lib/settings-data";
import { useSessionStore } from "@/stores/session";

export default function TeamPage() {
  const role = useSessionStore((state) => state.principal?.role);
  const canManage = role === "owner" || role === "admin";
  const [members, setMembers] = useState<MembershipRecord[]>([]);
  const [deskEmails, setDeskEmails] = useState<Set<string> | null>(new Set());
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteRole, setInviteRole] = useState<(typeof INVITE_ROLES)[number]>("agent");
  const [inviteLink, setInviteLink] = useState("");
  const [remove, setRemove] = useState<MembershipRecord | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [rows, desk] = await Promise.all([
        tenantPage<MembershipRecord>("/organisations/me/users"),
        // Desk profiles, to show who can take escalations (IA-82). Not fatal if the roster can't load.
        tenantPage<{ email?: string; status: string }>("/workforce/agents").catch(() => null),
      ]);
      setMembers(rows);
      setDeskEmails(desk ? new Set(desk.filter((a) => a.status === "active" && a.email).map((a) => a.email!.toLowerCase())) : null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load the team.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManage) void load();
    else setLoading(false);
  }, [canManage, load]);

  async function invite() {
    setError("");
    setInviteError("");
    setInviting(true);
    try {
      const created = await tenantApi<MembershipRecord>("/organisations/me/users/invite", {
        method: "POST",
        body: JSON.stringify({ email, full_name: fullName, role: inviteRole }),
      });
      const link = created.invitation_token
        ? `${window.location.origin}/accept-invite?token=${created.invitation_token}`
        : "";
      setInviteLink(link);
      setInviteOpen(false);
      setEmail("");
      setFullName("");
      setEmailTouched(false);
      setToast(link ? "Invitation created. Copy the link — it is shown once." : "Invitation updated.");
      await load();
    } catch (caught) {
      // Keep the dialog open and show the reason where the user is looking.
      setInviteError(caught instanceof ApiError ? caught.message : "Could not invite that person.");
    } finally {
      setInviting(false);
    }
  }

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const seatsBlocked = /no available seats|upgrade the plan/i.test(inviteError);

  async function suspend() {
    if (!remove) return;
    try {
      await tenantApi(`/organisations/me/users/${remove.id}/suspend`, { method: "PATCH" });
      setToast(`${remove.full_name || remove.email} no longer has access.`);
      setRemove(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not suspend that member.");
      setRemove(null);
    }
  }

  async function copyLink() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setToast("Invite link copied.");
    } catch {
      // Clipboard access can be denied (unfocused tab, permissions). Say so instead of failing silently.
      setToast("Couldn’t copy automatically. Select the link above and copy it.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Team & roles"
        eyebrow="Settings"
        description="Invite colleagues and control what each role can access."
        actions={
          canManage ? (
            <Button variant="brand" size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus size={14} /> Invite member
            </Button>
          ) : null
        }
      />

      {!canManage ? (
        <p className="text-muted-foreground text-sm">
          Only an owner or admin can manage memberships.
        </p>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Desk</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-muted-foreground">
                      Loading members…
                    </TableCell>
                  </TableRow>
                ) : (
                  members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="bg-secondary text-foreground grid size-7 shrink-0 place-items-center rounded-full font-mono text-2xs font-semibold">
                            {initialsFor(member.full_name || member.email)}
                          </span>
                          <span>
                            <span className="block font-medium">
                              {member.full_name || member.email}
                            </span>
                            <span className="text-muted-foreground block text-xs">{member.email}</span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{roleLabel(member.role)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            member.status === "active"
                              ? "border-verified/40 bg-verified-bg text-verified"
                              : "border-degraded/40 bg-degraded-bg text-degraded"
                          }
                        >
                          {humanize(member.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {member.joined_at ? formatDate(member.joined_at) : "Pending"}
                      </TableCell>
                      <TableCell data-cy="desk-readiness" className="text-sm">
                        {deskEmails === null
                          ? "Unknown"
                          : deskEmails.has(member.email.toLowerCase())
                            ? "On the desk"
                            : member.role === "agent" && member.status === "active"
                              ? "No desk profile"
                              : "—"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={member.role === "owner" || member.status === "suspended"}
                          onClick={() => setRemove(member)}
                          aria-label={`Suspend ${member.full_name || member.email}`}
                        >
                          <X size={14} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      {inviteLink ? (
        <Card>
          <CardHeader>
            <CardTitle>Invite link</CardTitle>
            <CardDescription>Share this once. It is not shown again.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            <Input readOnly value={inviteLink} />
            <Button type="button" variant="outline" onClick={() => void copyLink()}>
              <Copy size={14} /> Copy
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Role permissions</CardTitle>
          <CardDescription>What each role can access in the console</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rolePermissions.map((entry) => (
              <div key={entry.role} className="rounded-xl border p-4">
                <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold">
                  <Shield size={13} className="text-muted-foreground" /> {roleLabel(entry.role)}
                </p>
                <ul className="space-y-1.5">
                  {entry.permissions.map((permission) => (
                    <li
                      key={permission}
                      className="text-muted-foreground flex items-start gap-1.5 text-xs"
                    >
                      <Check size={11} className="mt-0.5 shrink-0 text-verified" /> {permission}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={inviteOpen} onOpenChange={(open) => { setInviteOpen(open); if (!open) setInviteError(""); }}>
        <DialogContent>
          <DialogHeader>
            <span className="bg-brand/10 text-brand-text mb-1 grid size-10 place-items-center rounded-xl">
              <Mail size={19} />
            </span>
            <p className="text-muted-foreground text-2xs font-semibold tracking-wide">
              INVITE MEMBER
            </p>
            <DialogTitle>Invite a colleague</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">Full name <span aria-hidden className="text-destructive">*</span></Label>
              <Input
                id="invite-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Amaka Nwosu"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email address <span aria-hidden className="text-destructive">*</span></Label>
              <Input
                id="invite-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => setEmailTouched(true)}
                aria-invalid={emailTouched && !emailValid}
                aria-describedby="invite-email-error"
                placeholder="name@company.com"
              />
              {emailTouched && !emailValid ? (
                <p id="invite-email-error" role="alert" className="text-destructive text-xs">
                  Enter a valid email address, like name@company.com.
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={inviteRole}
                onValueChange={(value) => setInviteRole(value as (typeof INVITE_ROLES)[number])}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INVITE_ROLES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {roleLabel(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {seatsBlocked ? (
            <PlanGate
              compact
              title="Your plan has no free seats"
              description="Every teammate takes a seat. Upgrade your plan to invite more people, or remove a pending invitation."
              ctaLabel="Upgrade plan"
            />
          ) : inviteError ? (
            <p role="alert" className="text-destructive text-sm">{inviteError}</p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!emailValid || !fullName.trim() || inviting} onClick={() => void invite()}>
              {inviting ? "Sending…" : "Create invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!remove}
        destructive
        title={`Suspend ${remove?.full_name || remove?.email || "this member"}?`}
        description={remove?.email ?? ""}
        consequence="They lose access immediately and their sessions are revoked."
        confirmLabel="Suspend member"
        onConfirm={() => void suspend()}
        onClose={() => setRemove(null)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
