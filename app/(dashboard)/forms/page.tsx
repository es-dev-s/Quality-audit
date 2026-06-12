import { PageFrame } from "@/components/dashboard/page-frame";
import { FormsHub } from "@/components/forms/forms-hub";
import { getFormsPageData } from "@/lib/actions/templates";

export default async function FormsPage() {
  const { templates, activeTemplateId, canManage } = await getFormsPageData();

  return (
    <PageFrame
      title="Forms"
      description="Select an audit form assigned to your role and begin scoring"
    >
      <FormsHub
        templates={templates}
        activeTemplateId={activeTemplateId}
        canManage={canManage}
      />
    </PageFrame>
  );
}
