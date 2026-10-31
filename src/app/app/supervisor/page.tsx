import { redirect } from "next/navigation";

export default function SupervisorRootPage() {
  redirect("/app/supervisor/queues");
}
