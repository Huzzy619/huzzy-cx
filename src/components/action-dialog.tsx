"use client";

import { AlertTriangle, Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function ActionDialog({
  open,
  title,
  description,
  consequence,
  confirmLabel,
  onConfirm,
  onClose,
  destructive = false,
  children,
  confirmDisabled = false,
}: {
  open: boolean;
  title: string;
  description: string;
  consequence: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  destructive?: boolean;
  children?: ReactNode;
  confirmDisabled?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader className="sm:text-left">
          <span
            className={cn(
              "mb-2 grid size-10 place-items-center rounded-xl",
              destructive
                ? "bg-destructive/10 text-destructive"
                : "bg-brand/10 text-brand",
            )}
          >
            {destructive ? <AlertTriangle size={19} /> : <Check size={19} />}
          </span>
          <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            Please confirm
          </p>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <div className="bg-muted/50 space-y-1 rounded-lg border border-border px-3 py-2.5 text-sm">
          <b className="block font-medium">What happens next</b>
          <span className="text-muted-foreground">{consequence}</span>
        </div>
        <DialogFooter className="sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Go back
          </Button>
          <Button
            variant={destructive ? "destructive" : "brand"}
            disabled={confirmDisabled}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Toast({
  message,
  onDismiss,
  tone = "success",
}: {
  message: string;
  onDismiss: () => void;
  tone?: "success" | "error";
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  const error = tone === "error";

  return (
    <div
      aria-live={error ? "assertive" : "polite"}
      className="bg-card text-card-foreground fixed top-16 left-1/2 z-[60] w-[calc(100%-2rem)] -translate-x-1/2 flex max-w-sm items-start gap-3 rounded-xl border border-border px-4 py-3 shadow-lg"
      role={error ? "alert" : "status"}
    >
      <span
        className={cn(
          "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg",
          error ? "bg-destructive/10 text-destructive" : "bg-brand/10 text-brand",
        )}
      >
        {error ? <AlertTriangle size={15} /> : <Check size={15} />}
      </span>
      <span className="flex-1 text-sm leading-snug">{message}</span>
      <button
        aria-label="Dismiss notification"
        className="text-muted-foreground hover:text-foreground"
        onClick={onDismiss}
        type="button"
      >
        <X size={14} />
      </button>
    </div>
  );
}
