"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import type { AuditRow } from "@/lib/audit/types";
import {
  computeQmsAnalytics,
  type AnalyticsAuditRecord,
} from "@/lib/audit/analytics-metrics";

function parseRows(value: unknown): AuditRow[] {
  if (!Array.isArray(value)) return [];
  return value as AuditRow[];
}

async function fetchAnalyticsRecords(): Promise<AnalyticsAuditRecord[]> {
  const submissions = await prisma.auditSubmission.findMany({
    select: {
      id: true,
      agent: true,
      supervisor: true,
      auditor: true,
      type: true,
      callDate: true,
      qualityPct: true,
      finalPct: true,
      hasFatal: true,
      feedbackStatus: true,
      rows: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return submissions.map((s) => ({
    id: s.id,
    agent: s.agent,
    supervisor: s.supervisor,
    auditor: s.auditor,
    type: s.type,
    callDate: s.callDate,
    qualityPct: s.qualityPct,
    finalPct: s.finalPct,
    hasFatal: s.hasFatal,
    feedbackStatus: s.feedbackStatus,
    rows: parseRows(s.rows),
  }));
}

export async function getAnalyticsData() {
  await requireAuth();
  const records = await fetchAnalyticsRecords();
  return {
    ...computeQmsAnalytics(records),
    fetchedAt: new Date().toISOString(),
    recordCount: records.length,
  };
}

export type AnalyticsPageData = Awaited<ReturnType<typeof getAnalyticsData>>;
