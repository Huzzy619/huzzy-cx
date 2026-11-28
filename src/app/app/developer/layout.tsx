import { SettingsFrame } from "@/components/console/settings-frame";

/** Developer pages are a section of the Settings hub (SPACE-51) and share its sub-nav. */
export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame>{children}</SettingsFrame>;
}
