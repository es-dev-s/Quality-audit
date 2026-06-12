import { PageFrame } from "@/components/dashboard/page-frame";
import { AuditTemplatesManager } from "@/components/templates/audit-templates-manager";
import { getTemplatesManagerData } from "@/lib/actions/templates";

type FormTemplatesPageProps = {
  searchParams: Promise<{ new?: string }>;
};

export default async function FormTemplatesPage({
  searchParams,
}: FormTemplatesPageProps) {
  const { new: newParam } = await searchParams;
  const { templates, activeTemplateId, canManage, roleOptions } =
    await getTemplatesManagerData();

  return (
    <PageFrame
      title="Form templates"
      description="Create audit rubrics, assign them to roles, and manage scoring parameters"
    >
      <AuditTemplatesManager
        templates={templates}
        activeTemplateId={activeTemplateId}
        canManage={canManage}
        roleOptions={roleOptions}
        startWithNew={newParam === "1"}
      />
    </PageFrame>
  );
}
