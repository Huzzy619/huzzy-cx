"use client";

import { Globe, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

import { ActionDialog } from "@/components/action-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, api } from "@/lib/api";
import { timeAgo } from "@/lib/format";

/** One signed-in browser or phone (GET /api/v1/auth/devices). MOB-WEB-02. */
export type Device = {
  id: string;
  kind: "web" | "mobile";
  platform: "web" | "ios" | "android";
  name: string;
  app_version: string;
  created_at: string;
  last_seen_at: string;
  organisation_id: string | null;
  current: boolean;
};

const PLATFORM_LABEL: Record<Device["platform"], string> = {
  web: "Browser",
  ios: "iPhone",
  android: "Android phone",
};

export function deviceTitle(device: Device): string {
  return device.name || PLATFORM_LABEL[device.platform] || "Device";
}

export function deviceDetail(device: Device): string {
  const parts = [device.current ? "This device" : `Last active ${timeAgo(device.last_seen_at)}`];
  if (device.kind === "mobile" && device.app_version) parts.push(`Kora ${device.app_version}`);
  return parts.join(" · ");
}

/** Lists every signed-in browser and phone; signing one out ends its session at once. */
export function DeviceSessions({ onNotice }: { onNotice: (message: string) => void }) {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Device | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      setDevices(await api<Device[]>("/api/v1/auth/devices"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load your devices.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function revoke(device: Device) {
    setBusy(true);
    try {
      await api(`/api/v1/auth/devices/${encodeURIComponent(device.id)}`, { method: "DELETE" });
      setDevices((list) => list?.filter((d) => d.id !== device.id) ?? null);
      onNotice(`${deviceTitle(device)} was signed out.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not sign that device out.");
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  return (
    <Card data-testid="device-sessions">
      <CardHeader>
        <CardTitle>Devices</CardTitle>
        <CardDescription>Browsers and phones signed in to your account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {devices === null && !error ? (
          <p role="status" className="text-muted-foreground text-sm">
            Loading devices…
          </p>
        ) : null}
        {error ? (
          <div role="alert" className="space-y-2 text-sm text-critical">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : null}
        {devices?.length === 0 ? (
          <p className="text-muted-foreground text-sm">No other devices are signed in.</p>
        ) : null}
        <ul className="divide-border divide-y">
          {devices?.map((device) => {
            const Icon = device.kind === "mobile" ? Smartphone : Globe;
            return (
              <li key={device.id} className="flex items-center gap-3 py-3" data-testid="device-row">
                <span className="bg-muted text-muted-foreground grid size-9 shrink-0 place-items-center rounded-lg">
                  <Icon size={17} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{deviceTitle(device)}</p>
                  <p className="text-muted-foreground text-xs">{deviceDetail(device)}</p>
                </div>
                {device.current ? (
                  <Badge variant="secondary">This device</Badge>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setPending(device)}>
                    Sign out
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
      <ActionDialog
        open={!!pending}
        destructive
        title={`Sign out ${pending ? deviceTitle(pending) : "this device"}?`}
        description={pending ? deviceDetail(pending) : ""}
        consequence="It will need to sign in again. A phone stops receiving offers and alerts."
        confirmLabel="Sign out device"
        confirmDisabled={busy}
        onConfirm={() => pending && void revoke(pending)}
        onClose={() => setPending(null)}
      />
    </Card>
  );
}
