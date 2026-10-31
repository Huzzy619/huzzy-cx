"use client";

import { Check, Mail, Shield, UserPlus, X } from "lucide-react";
import { useState } from "react";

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
import { rolePermissions, teamMembers as seed, type TeamMember } from "@/lib/settings-data";
import { cn } from "@/lib/utils";

const roles: TeamMember["role"][] = [
  "Owner",
  "Admin",
  "Supervisor",
  "Agent",
  "Designer",
  "Developer",
];

const avatarTone: Record<string, string> = {
  peach: "bg-[#f2ddd1] text-[#875947]",
  blue: "bg-[#dce6f3] text-[#586d8a]",
  lavender: "bg-[#e7e0f0] text-[#6c6089]",
  green: "bg-[#dcecdf] text-[#4f755c]",
  yellow: "bg-[#f3e9c9] text-[#8d724c]",
};

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>(seed);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("Agent");
  const [remove, setRemove] = useState<TeamMember | null>(null);
  const [toast, setToast] = useState("");

  function invite() {
    setMembers((current) => [
      ...current,
      {
        id: `u-${Date.now()}`,
        name: email.split("@")[0] || "New member",
        initials: (email[0] ?? "N").toUpperCase(),
        color: "peach",
        email,
        role,
        status: "Invited",
        lastActive: "Pending",
      },
    ]);
    setInviteOpen(false);
    setEmail("");
    setToast(`Invitation queued for ${email || "the new member"} in this preview.`);
  }

  function changeRole(id: string, nextRole: TeamMember["role"]) {
    setMembers((current) =>
      current.map((member) => (member.id === id ? { ...member, role: nextRole } : member)),
    );
    setToast("Role updated in this preview.");
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Team & roles"
        description="Invite colleagues and control what each role can access."
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus size={14} /> Invite member
          </Button>
        }
      />
      <SettingsNav />

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last active</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold",
                          avatarTone[member.color],
                        )}
                      >
                        {member.initials}
                      </span>
                      <span>
                        <span className="block font-medium">{member.name}</span>
                        <span className="text-muted-foreground block text-xs">{member.email}</span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={member.role}
                      disabled={member.role === "Owner"}
                      onValueChange={(v) => changeRole(member.id, v as TeamMember["role"])}
                    >
                      <SelectTrigger
                        className="w-[140px]"
                        size="sm"
                        aria-label={`Role for ${member.name}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((item) => (
                          <SelectItem key={item} value={item}>
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        member.status === "Active"
                          ? "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                          : "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                      }
                    >
                      {member.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{member.lastActive}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={member.role === "Owner"}
                      onClick={() => setRemove(member)}
                      aria-label={`Remove ${member.name}`}
                    >
                      <X size={14} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                id="invite-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@northstar.example"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as TeamMember["role"])}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roles
                    .filter((item) => item !== "Owner")
                    .map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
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
            <Button disabled={!email.includes("@")} onClick={invite}>
              Send invitation
            </Button>
          </DialogFooter>
          <p className="text-muted-foreground text-center text-[11px]">
            Preview only — no email is sent.
          </p>
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!remove}
        destructive
        title={`Remove ${remove?.name}?`}
        description={remove?.email ?? ""}
        consequence="They would lose access immediately and their sessions would be revoked."
        confirmLabel="Remove member"
        onConfirm={() => {
          setMembers((current) => current.filter((member) => member.id !== remove?.id));
          setToast("Member removed in this preview.");
        }}
        onClose={() => setRemove(null)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
