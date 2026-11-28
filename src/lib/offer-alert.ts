"use client";

const SOUND_KEY = "kora.desk.ring";

/** Whether the offer ring is on for this browser (default on; RT-20). */
export function ringEnabled() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setRingEnabled(on: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
}

/** Ask once, when the agent first goes Available (not at sign-in). */
export function requestOfferNotifications() {
  if (typeof Notification === "undefined" || Notification.permission !== "default") return;
  void Notification.requestPermission().catch(() => undefined);
}

/**
 * A short two-tone ring and, when the tab is hidden, a browser notification (RT-20).
 * Uses Web Audio so no asset is needed; silently does nothing where audio or notifications are blocked.
 */
export function ringForOffer() {
  if (ringEnabled()) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        [880, 660].forEach((frequency, index) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, ctx.currentTime + index * 0.22);
          gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + index * 0.22 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + index * 0.22 + 0.2);
          osc.connect(gain).connect(ctx.destination);
          osc.start(ctx.currentTime + index * 0.22);
          osc.stop(ctx.currentTime + index * 0.22 + 0.21);
        });
        window.setTimeout(() => void ctx.close().catch(() => undefined), 800);
      }
    } catch {
      /* audio blocked until the page has had a user gesture */
    }
  }
  if (document.hidden && typeof Notification !== "undefined" && Notification.permission === "granted") {
    try {
      new Notification("New escalation waiting", { body: "Open the escalation desk to accept it.", tag: "kora-offer" });
    } catch {
      /* notifications unavailable */
    }
  }
}
