import { redirect } from "next/navigation";
import { getActiveTemplateId } from "@/lib/actions/templates";

export default async function AuditFormPage() {
  const activeTemplateId = await getActiveTemplateId();
  redirect(`/forms/audit/${activeTemplateId}`);
}
