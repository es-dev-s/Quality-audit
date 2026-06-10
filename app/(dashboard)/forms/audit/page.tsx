import { PageFrame } from "@/components/dashboard/page-frame";
import { AuditForm } from "@/components/forms/audit-form";
import { getAuditors } from "@/lib/actions/audit";
import { DEFAULT_TEMPLATE } from "@/lib/audit/seed-data";

export default async function AuditFormPage() {
  const auditors = await getAuditors();

  return (
    <PageFrame
      title="Audit Form"
      description={DEFAULT_TEMPLATE.name}
    >
      <AuditForm auditors={auditors} />
    </PageFrame>
  );
}
