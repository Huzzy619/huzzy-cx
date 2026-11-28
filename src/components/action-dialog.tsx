"use client";

import { AlertTriangle, Check } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { toast as sonnerToast } from "sonner";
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
                : "bg-brand/10 text-brand-text",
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

/**
 * One toaster for the console (RT-50): this adapter keeps the existing `{toast ? <Toast …/> : null}` call
 * sites and shows the message through Sonner (bottom-right, stacked, polite / assertive for errors).
 */
export function Toast({
  message,
  onDismiss,
  tone = "success",
}: {
  message: string;
  onDismiss: () => void;
  tone?: "success" | "error";
}) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  useEffect(() => {
    const options = { duration: 5000, onDismiss: () => dismissRef.current(), onAutoClose: () => dismissRef.current() };
    const id = tone === "error" ? sonnerToast.error(message, options) : sonnerToast.success(message, options);
    return () => {
      sonnerToast.dismiss(id);
    };
  }, [message, tone]);
  return null;
}
