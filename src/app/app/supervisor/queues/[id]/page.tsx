import { RecordDetail } from "@/components/record-detail";

export default async function QueueDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RecordDetail section="queues" id={id} />;
}
