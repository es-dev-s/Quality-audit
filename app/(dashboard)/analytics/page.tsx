import { PageFrame } from "@/components/dashboard/page-frame";
import { QmsAnalytics } from "@/components/analytics/qms-analytics";
import { getAnalyticsData } from "@/lib/actions/analytics";

export default async function AnalyticsPage() {
  const data = await getAnalyticsData();

  return (
    <PageFrame
      title="Analytics"
      description="QMS performance insights — overview, parameters, teams, agents, compliance, and auditors"
    >
      <QmsAnalytics data={data} />
    </PageFrame>
  );
}
