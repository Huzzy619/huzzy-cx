"use client";

import { CircleAlert, Headphones, Phone, Clock3, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Toast } from "@/components/action-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInteractionStore } from "@/stores/interaction";
import { usePresenceStore } from "@/stores/presence";
import { useSoftphoneStore } from "@/stores/softphone";
import { offerCustomer } from "@/lib/workspace-data";
import { usePersonaStore } from "@/stores/persona";

const OFFER_TIMEOUT = 20;

export function IncomingOffer() {
  const { offer, clearOffer, startCall } = useInteractionStore();
  const setPresence = usePresenceStore((s) => s.setPresence);
  const resetSoftphone = useSoftphoneStore((s) => s.reset);
  const setPersona = usePersonaStore((s) => s.setPersona);
  const [remaining, setRemaining] = useState(OFFER_TIMEOUT);
  const [toast, setToast] = useState("");
  const acceptRef = useRef<HTMLButtonElement>(null);
  const acceptingRef = useRef(false);

  useEffect(() => {
    if (!offer) return;
    setRemaining(OFFER_TIMEOUT);
    acceptRef.current?.focus();
    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setPresence("available");
          clearOffer();
          setToast("Offer timed out and returned to the queue.");
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [offer, clearOffer, setPresence]);

  const progress = Math.max(0, remaining / OFFER_TIMEOUT);

  function accept() {
    const activeOffer = offer;
    if (!activeOffer) return;
    acceptingRef.current = true;
    setPresence("busy");
    resetSoftphone();
    startCall(
      {
        id: `call-${activeOffer.id}`,
        customer: activeOffer.customer,
        initials: activeOffer.initials,
        phone: offerCustomer.phone,
        queue: activeOffer.queue,
        direction: "Inbound",
        startedAt: Date.now(),
      },
      {
        customer: offerCustomer.customer,
        initials: offerCustomer.initials,
        phone: offerCustomer.phone,
        kyc: offerCustomer.kyc,
        verification: offerCustomer.verification,
        intent: offerCustomer.intent,
        details: offerCustomer.details,
        reference: offerCustomer.reference,
        status: offerCustomer.status,
      },
    );
    setPersona("agent");
    clearOffer();
    setToast("Call connected in this preview. Use the audio dock to manage the session.");
  }

  function decline() {
    setPresence("available");
    clearOffer();
    setToast("Offer declined. The interaction returns to the queue.");
  }

  return (
    <>
      <Dialog
        open={!!offer}
        onOpenChange={(next) => {
          if (next) return;
          if (acceptingRef.current) {
            acceptingRef.current = false;
            return;
          }
          if (useInteractionStore.getState().offer) decline();
        }}
      >
        <DialogContent
          className="sm:max-w-md"
          showCloseButton={false}
          aria-labelledby="offer-title"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground absolute top-4 right-4"
            aria-label="Dismiss offer"
            onClick={decline}
          >
            <X size={16} />
          </button>
          <DialogHeader className="sm:text-left">
            <span className="bg-brand/10 text-brand mb-2 grid size-12 place-items-center rounded-full">
              <Phone size={20} className="animate-pulse" />
            </span>
            <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              Incoming interaction · Preview
            </p>
            <DialogTitle id="offer-title">{offer?.queue}</DialogTitle>
            <p className="text-muted-foreground text-sm">
              {offer?.customer} <span>·</span> Inbound voice <span>·</span> Waited{" "}
              {offer
                ? `${(offer.waitedSeconds / 60).toFixed(0).padStart(2, "0")}:${(offer.waitedSeconds % 60).toString().padStart(2, "0")}`
                : "00:00"}
            </p>
          </DialogHeader>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
              <span className="text-muted-foreground inline-flex items-center gap-1.5">
                <Headphones size={13} /> Delivery
              </span>
              <b className="font-medium">Browser (WebRTC)</b>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
              <span className="text-muted-foreground inline-flex items-center gap-1.5">
                <Clock3 size={13} /> Ringing
              </span>
              <b className="font-medium tabular-nums">{remaining}s remaining</b>
            </div>
            <div className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden>
              <i
                className="bg-brand block h-full rounded-full transition-[width] duration-1000 ease-linear"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <div className="text-muted-foreground flex gap-2 rounded-lg border border-border px-3 py-2 text-xs">
              <CircleAlert size={13} className="mt-0.5 shrink-0" />
              No live customer record or media is connected in this preview.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={decline}>
              Decline
            </Button>
            <Button variant="brand" onClick={accept} ref={acceptRef}>
              <Headphones size={13} /> Accept &amp; answer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}
