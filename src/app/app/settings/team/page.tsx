"use client";

import { Check, Copy, Mail, Shield, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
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
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviteRole, setInviteRole] = useState<(typeof INVITE_ROLES)[number]>("agent");
  const [inviteLink, setInviteLink] = useState("");
  const [remove, setRemove] = useState<MembershipRecord | null>(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setMembers(await tenantPage<MembershipRecord>("/organisations/me/users"));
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
      setToast(link ? "Invitation created. Copy the link — it is shown once." : "Invitation updated.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not invite that person.");
    }
  }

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
    await navigator.clipboard.writeText(inviteLink);
    setToast("Invite link copied.");
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Team & roles"
        description="Invite colleagues and control what each role can access."
        actions={
          canManage ? (
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlus size={14} /> Invite member
            </Button>
          ) : null
        }
      />
      <SettingsNav />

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
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground">
                      Loading members…
                    </TableCell>
                  </TableRow>
                ) : (
                  members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="bg-secondary text-foreground grid size-7 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold">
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
                              ? "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                              : "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                          }
                        >
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {member.joined_at ? new Date(member.joined_at).toLocaleDateString() : "Pending"}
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
                  <Shield size={13} className="text-muted-foreground" /> {entry.role}
                </p>
                <ul className="space-y-1.5">
                  {entry.permissions.map((permission) => (
                    <li
                      key={permission}
                      className="text-muted-foreground flex items-start gap-1.5 text-xs"
                    >
                      <Check size={11} className="mt-0.5 shrink-0 text-emerald-600" /> {permission}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <span className="bg-brand/10 text-brand mb-1 grid size-10 place-items-center rounded-xl">
              <Mail size={19} />
            </span>
            <p className="text-muted-foreground text-[11px] font-semibold tracking-wide">
              INVITE MEMBER
            </p>
            <DialogTitle>Invite a colleague</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">Full name</Label>
              <Input
                id="invite-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Amaka Nwosu"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                id="invite-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.com"
              />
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!email.includes("@") || !fullName.trim()} onClick={() => void invite()}>
              Create invitation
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
