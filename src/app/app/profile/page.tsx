"use client";

import { Camera, KeyRound, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { personas } from "@/lib/persona";
import { passwordValid } from "@/lib/password";
import { cn } from "@/lib/utils";
import { usePersonaStore } from "@/stores/persona";

const avatarColors = ["peach", "blue", "green", "lavender", "yellow"];
const avatarTone: Record<string, string> = {
  peach: "bg-[#f2ddd1] text-[#875947]",
  blue: "bg-[#dce6f3] text-[#586d8a]",
  green: "bg-[#dcecdf] text-[#4f755c]",
  lavender: "bg-[#e7e0f0] text-[#6c6089]",
  yellow: "bg-[#f3e9c9] text-[#8d724c]",
};

export default function ProfilePage() {
  const persona = usePersonaStore((s) => s.persona);
  const meta = personas.find((p) => p.id === persona) ?? personas[0];
  const initials = meta.role
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

  const [photoIdx, setPhotoIdx] = useState(0);
  const [fullName, setFullName] = useState(meta.role.replace(".", ""));
  const [email, setEmail] = useState(`${persona}@northstar.example`);
  const [phone, setPhone] = useState("+234 801 234 5678");
  const [jobTitle, setJobTitle] = useState(meta.label);
  const [location, setLocation] = useState("Lagos, Nigeria");
  const [timezone, setTimezone] = useState("Africa/Lagos (WAT)");
  const [language, setLanguage] = useState("English");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [notifyQA, setNotifyQA] = useState(true);
  const [notifyMentions, setNotifyMentions] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(false);
  const [toast, setToast] = useState("");

  const mismatch = confirmPw.length > 0 && confirmPw !== newPw;
  const sameAsCurrent = newPw.length > 0 && newPw === currentPw;
  const pwValid = currentPw.length > 0 && passwordValid(newPw) && !mismatch && !sameAsCurrent;

  function savePassword() {
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setToast("Password updated in this preview. Other sessions would be signed out.");
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="My profile"
        description="Your personal details, password and preferences."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile picture &amp; details</CardTitle>
              <CardDescription>
                Shown across the console and in conversations you join
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <span
                  className={cn(
                    "grid size-14 place-items-center rounded-full font-mono text-sm font-semibold",
                    avatarTone[avatarColors[photoIdx]],
                  )}
                >
                  {initials}
                </span>
                <div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPhotoIdx((photoIdx + 1) % avatarColors.length);
                      setToast("Profile photo updated in this preview.");
                    }}
                  >
                    <Camera size={14} /> Change photo
                  </Button>
                  <p className="text-muted-foreground mt-1.5 text-xs">
                    Prototype picker · cycles through preset avatar styles.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="full-name">Full name</Label>
                  <Input
                    id="full-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="job-title">Job title</Label>
                  <Input
                    id="job-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="work-email">Work email</Label>
                <Input
                  id="work-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone number</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Africa/Lagos (WAT)">Africa/Lagos (WAT)</SelectItem>
                      <SelectItem value="Europe/London (GMT)">Europe/London (GMT)</SelectItem>
                      <SelectItem value="Africa/Accra (GMT)">Africa/Accra (GMT)</SelectItem>
                      <SelectItem value="America/New_York (ET)">America/New_York (ET)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="French">French</SelectItem>
                      <SelectItem value="Yoruba">Yoruba</SelectItem>
                      <SelectItem value="Twi">Twi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                  <UserRound size={13} /> Changes are stored locally in this preview.
                </span>
                <Button
                  onClick={() => setToast("Profile details saved locally in this preview.")}
                >
                  Save changes
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Update password</CardTitle>
              <CardDescription>
                Choose a strong password you don&apos;t use elsewhere
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current">Current password</Label>
                <PasswordField
                  id="current"
                  value={currentPw}
                  onChange={setCurrentPw}
                  placeholder="Enter your current password"
                  autoComplete="current-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new">New password</Label>
                <PasswordField id="new" value={newPw} onChange={setNewPw} showStrength />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm new password</Label>
                <PasswordField
                  id="confirm"
                  value={confirmPw}
                  onChange={setConfirmPw}
                  placeholder="Re-enter your new password"
                />
              </div>
              {mismatch ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  Passwords don&apos;t match yet.
                </p>
              ) : null}
              {!mismatch && sameAsCurrent ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  New password must differ from your current one.
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                  <ShieldCheck size={13} /> Passwords are validated locally in this preview.
                </span>
                <Button disabled={!pwValid} onClick={savePassword}>
                  Update password
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>
                Choose what reaches you while you&apos;re in the console
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  [
                    "QA evaluations",
                    "When an evaluation on your conversations is ready or flagged",
                    notifyQA,
                    setNotifyQA,
                  ],
                  [
                    "Mentions & interventions",
                    "When a supervisor monitors, whispers or takes over your call",
                    notifyMentions,
                    setNotifyMentions,
                  ],
                  [
                    "Daily performance digest",
                    "A morning summary of your metrics and schedule",
                    notifyDigest,
                    setNotifyDigest,
                  ],
                ] as const
              ).map(([title, detail, checked, setter]) => (
                <div
                  key={title}
                  className="flex items-start justify-between gap-4 rounded-xl border px-3 py-3"
                >
                  <div className="space-y-0.5">
                    <Label className="text-sm font-medium">{title}</Label>
                    <p className="text-muted-foreground text-xs">{detail}</p>
                  </div>
                  <Switch checked={checked} onCheckedChange={setter} />
                </div>
              ))}
              <div className="flex justify-end border-t pt-4">
                <Button
                  variant="outline"
                  onClick={() => setToast("Notification preferences saved in this preview.")}
                >
                  Save preferences
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <KeyRound size={16} />
              </span>
              <CardTitle className="text-base">Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {(
                [
                  ["Workspace", "Northstar Financial"],
                  ["Role", meta.label],
                  ["Multi-factor auth", "Enabled"],
                  ["Last password change", "12 days ago"],
                  ["Active sessions", "2 devices"],
                ] as const
              ).map(([label, value]) => (
                <div className="flex justify-between gap-3" key={label}>
                  <span className="text-muted-foreground shrink-0">{label}</span>
                  <span className="text-right font-medium">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="border-red-300/50">
            <CardHeader className="pb-2">
              <span className="mb-1 grid size-8 place-items-center rounded-lg bg-red-500/10 text-red-700 dark:text-red-300">
                <LogOut size={16} />
              </span>
              <CardTitle className="text-base">Sessions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-sm">
                Sign out of every device where you&apos;re currently signed in to Kora CX.
              </p>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setToast("Sign-out-everywhere is disabled in this preview.")}
              >
                Sign out everywhere
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
