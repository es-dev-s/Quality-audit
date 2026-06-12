import { PageFrame } from "@/components/dashboard/page-frame";
import { DashboardAnalytics } from "@/components/dashboard/dashboard-analytics";
import { getDashboardAuditData } from "@/lib/actions/audit";
import Link from "next/link";

export default async function DashboardPage() {
  const data = await getDashboardAuditData();

  return (
    <PageFrame
      title="Dashboard"
      description="Quality performance overview with trends, distribution, and audit targets"
    >
      <div className="dash-header-actions">
        <Link href="/forms/audit" className="ui-btn ui-btn--primary ui-btn--sm">
          New audit
        </Link>
      </div>
      <DashboardAnalytics data={data} />
    </PageFrame>
  );
}
