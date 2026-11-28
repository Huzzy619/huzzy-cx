import { create } from "zustand";

import { tenantApi } from "@/lib/api";

/** Desk density (S21 · TOK-40). Per user, with a channel default when unset. */
export type Density = "comfortable" | "compact";

type Prefs = { density: Density | null; channel_defaults: Record<string, Density> };

interface DeskPrefsStore {
  density: Density | null;
  channelDefaults: Record<string, Density>;
  loaded: boolean;
  error: string;
  load: () => Promise<void>;
  save: (density: Density | null) => Promise<void>;
}

const FALLBACK_DEFAULTS: Record<string, Density> = { whatsapp: "compact", voice: "comfortable" };

export const useDeskPrefs = create<DeskPrefsStore>((set) => ({
  density: null,
  channelDefaults: FALLBACK_DEFAULTS,
  loaded: false,
  error: "",
  load: async () => {
    try {
      const prefs = await tenantApi<Prefs>("/me/preferences");
      set({ density: prefs.density, channelDefaults: prefs.channel_defaults ?? FALLBACK_DEFAULTS, loaded: true, error: "" });
    } catch {
      // Defaults still apply; say so rather than pretend the preference loaded.
      set({ loaded: true, error: "Your display preference couldn’t be loaded. Using the default." });
    }
  },
  save: async (density) => {
    const prefs = await tenantApi<Prefs>("/me/preferences", { method: "PUT", body: JSON.stringify({ density }) });
    set({ density: prefs.density, channelDefaults: prefs.channel_defaults ?? FALLBACK_DEFAULTS, error: "" });
  },
}));

/** The density the desk uses: the user's choice, else the channel default. */
export function effectiveDensity(density: Density | null, channel: string | undefined, defaults: Record<string, Density>): Density {
  return density ?? defaults[channel ?? "voice"] ?? "comfortable";
}
