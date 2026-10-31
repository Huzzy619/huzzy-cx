import { GenericSection } from "@/components/generic-section";
import { customers } from "@/lib/section-configs";

export default function CustomersPage() {
  return <GenericSection config={customers} />;
}
