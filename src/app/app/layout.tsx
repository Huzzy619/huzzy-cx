import { ConsoleShell } from "@/components/console-shell";
import { SessionGate } from "@/components/session-gate";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <SessionGate>
      <ConsoleShell>{children}</ConsoleShell>
    </SessionGate>
  );
}
