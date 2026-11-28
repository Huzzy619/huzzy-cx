"use client";

import { useEffect, useState } from "react";

/**
 * Desk layout by viewport width (S21 · SPACE-36, CMP-70):
 * full ≥ 1280 · narrow 1024–1279 (Zone 4 is a sheet) · narrower 768–1023 (and Zone 1 is a
 * summary strip) · unsupported < 768 (a notice; the call itself keeps running).
 */
export type DeskLayout = "full" | "narrow" | "narrower" | "unsupported";

export function layoutFor(width: number): DeskLayout {
  if (width >= 1280) return "full";
  if (width >= 1024) return "narrow";
  if (width >= 768) return "narrower";
  return "unsupported";
}

export function useDeskLayout(): DeskLayout {
  const [layout, setLayout] = useState<DeskLayout>("full");
  useEffect(() => {
    const update = () => setLayout(layoutFor(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return layout;
}
