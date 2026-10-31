import { create } from "zustand";
import { personaLanding, type Persona } from "@/lib/persona";

interface PersonaStore {
  persona: Persona;
  setPersona: (persona: Persona) => void;
}

export const usePersonaStore = create<PersonaStore>((set) => ({
  persona: "supervisor",
  setPersona: (persona) => set({ persona }),
}));

export function landingFor(persona: Persona): string {
  return personaLanding[persona];
}
