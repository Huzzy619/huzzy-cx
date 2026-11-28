"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { create } from "zustand";

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** Display names for records in the URL, so breadcrumbs say "Card-bot", not a UUID (IA-70). */
export const useRecordTitles = create<{ titles: Record<string, string>; set: (id: string, title: string) => void }>(
  (set) => ({
    titles: {},
    set: (id, title) => set((state) => (state.titles[id] === title ? state : { titles: { ...state.titles, [id]: title } })),
  }),
);

export function isRecordId(segment: string) {
  return UUID.test(segment);
}

/** Publish `title` for the last record id in the current path (no-op on list pages). */
export function useRecordTitle(title: string | null | undefined) {
  const pathname = usePathname();
  const setTitle = useRecordTitles((state) => state.set);
  useEffect(() => {
    const id = pathname.split("/").filter(Boolean).reverse().find(isRecordId);
    if (id && title) setTitle(id, title);
  }, [pathname, title, setTitle]);
}
