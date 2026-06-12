import { notFound } from "next/navigation";
import { PageFrame } from "@/components/dashboard/page-frame";
import { AuditForm } from "@/components/forms/audit-form";
import { getAuditors } from "@/lib/actions/audit";
import { getAuditFormPageData } from "@/lib/actions/templates";

type AuditFormTemplatePageProps = {
  params: Promise<{ templateId: string }>;
};

export default async function AuditFormTemplatePage({
  params,
}: AuditFormTemplatePageProps) {
  const { templateId } = await params;
  const [auditors, pageData] = await Promise.all([
    getAuditors(),
    getAuditFormPageData(templateId),
  ]);

  if (!pageData) {
    notFound();
  }

  return (
    <PageFrame title="Audit Form" description={pageData.template.name}>
      <AuditForm
        auditors={auditors}
        template={pageData.template}
        templates={pageData.templates}
      />
    </PageFrame>
  );
}
