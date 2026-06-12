import { PageFrame } from "@/components/dashboard/page-frame";
import { AuditLogsTable } from "@/components/dashboard/audit-logs-table";
import { getAuditLogs } from "@/lib/actions/audit";

export default async function AuditLogsPage() {
  const { submissions } = await getAuditLogs();

  return (
    <PageFrame
      title="Audit Logs"
      description="Browse recent saved audits, scores, and submission history"
    >
      <AuditLogsTable submissions={submissions} />
    </PageFrame>
  );
}
