import { redirect } from "next/navigation";

/** History and Activity are one list now: Conversations (IA-31). */
export default function LegacyConversationsRedirect() {
  redirect("/app/interactions");
}
