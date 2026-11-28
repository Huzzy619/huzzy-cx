"use client";

import { useParams } from "next/navigation";

import { InterventionDesk } from "@/components/desk/intervention-desk";

/** The desk canvas in intervention mode (S26 · SPACE-20). */
export default function InterventionDeskPage() {
  const params = useParams<{ id: string }>();
  return <InterventionDesk interactionId={params.id} />;
}
