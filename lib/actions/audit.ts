"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateResults } from "@/lib/audit/calculate-results";
import { AUDITORS, DEFAULT_TEMPLATE } from "@/lib/audit/seed-data";
import type { AuditFormData, ScoresMap } from "@/lib/audit/types";

export async function getAuditors() {
  await requireAuth();
  const users = await prisma.user.findMany({
    select: { name: true, email: true },
    orderBy: { name: "asc" },
  });
  const names = users
    .map((u) => u.name || u.email)
    .filter(Boolean) as string[];
  return names.length > 0 ? names : [...AUDITORS];
}

export async function saveAuditSubmission(
  formData: AuditFormData,
  scores: ScoresMap
) {
  const session = await requireAuth();
  const result = calculateResults(formData, scores, DEFAULT_TEMPLATE);

  if (!result.ok) {
    return { error: result.error };
  }

  const record = result.record;

  await prisma.auditSubmission.create({
    data: {
      auditCode: record.id,
      submittedById: session.user.id,
      agent: record.agent,
      supervisor: record.supervisor || null,
      auditor: record.auditor || null,
      type: record.type,
      businessType: record.businessType,
      callDate: record.callDate,
      auditDate: record.auditDate,
      lob: record.lob,
      sublob: record.sublob || null,
      reason: record.reason || null,
      mobile: record.mobile || null,
      response: record.response || null,
      qualityPct: record.qualityPct,
      finalPct: record.finalPct,
      grade: record.grade,
      hasFatal: record.hasFatal,
      fatalList: record.fatalList,
      feedbackStatus: record.feedbackStatus,
      totalScored: record.totalScored,
      totalMax: record.totalMax,
      scores,
      catScores: record.catScores,
      rows: record.rows,
      record: record as unknown as object,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/forms");
  revalidatePath("/forms/audit");

  return { success: true, record };
}

export async function getDashboardAuditData() {
  await requireAuth();

  const submissions = await prisma.auditSubmission.findMany({
    include: {
      submittedBy: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const total = submissions.length;
  const fatalCount = submissions.filter((s) => s.hasFatal).length;
  const avgScore =
    total > 0
      ? Math.round(
          submissions.reduce((sum, s) => sum + s.finalPct, 0) / total
        )
      : 0;

  const gradeCounts = submissions.reduce<Record<string, number>>((acc, s) => {
    acc[s.grade] = (acc[s.grade] ?? 0) + 1;
    return acc;
  }, {});

  const agentCounts = submissions.reduce<Record<string, number>>((acc, s) => {
    acc[s.agent] = (acc[s.agent] ?? 0) + 1;
    return acc;
  }, {});

  const topAgents = Object.entries(agentCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return {
    total,
    fatalCount,
    avgScore,
    gradeCounts,
    topAgents,
    submissions: submissions.map((s) => ({
      id: s.id,
      auditCode: s.auditCode,
      agent: s.agent,
      lob: s.lob,
      sublob: s.sublob,
      reason: s.reason,
      type: s.type,
      businessType: s.businessType,
      callDate: s.callDate,
      auditDate: s.auditDate,
      auditor: s.auditor,
      qualityPct: s.qualityPct,
      finalPct: s.finalPct,
      grade: s.grade,
      hasFatal: s.hasFatal,
      submittedBy: s.submittedBy.name ?? s.submittedBy.email,
      createdAt: s.createdAt.toISOString(),
    })),
  };
}

export type DashboardAuditData = Awaited<ReturnType<typeof getDashboardAuditData>>;

export async function previewAuditScore(
  formData: AuditFormData,
  scores: ScoresMap
) {
  await requireAuth();
  return calculateResults(formData, scores, DEFAULT_TEMPLATE);
}
