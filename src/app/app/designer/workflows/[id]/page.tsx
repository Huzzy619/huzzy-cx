import { WorkflowBuilder } from "@/components/workflow-builder";

export default async function WorkflowDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ run?: string }>;
}) {
  const { id } = await params;
  const { run } = await searchParams;
  return <WorkflowBuilder definitionId={id} runId={run} />;
}
