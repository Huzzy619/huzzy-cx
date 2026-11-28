import { SettingsFrame } from "@/components/console/settings-frame";

/** Settings pages share the settings sub-nav; the hub (/app/settings) renders full width. */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame>{children}</SettingsFrame>;
}
