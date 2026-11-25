/** Settings pages are reached from the sidebar's Settings group, the single navigation for them. */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6">{children}</div>;
}
