"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateResults } from "@/lib/audit/calculate-results";
import { AUDITORS } from "@/lib/audit/seed-data";
import { getTemplateById } from "@/lib/actions/templates";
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
  scores: ScoresMap,
  templateId: string
) {
  const session = await requireAuth();
  const template = await getTemplateById(templateId);
  if (!template) {
    return { error: "Audit template not found." };
  }

  const result = calculateResults(formData, scores, template);

  if (!result.ok) {
    return { error: result.error };
  }

  const record = result.record;

  await prisma.auditSubmission.create({
    data: {
      auditCode: record.id,
      templateId: template.id,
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
  revalidatePath("/audit-logs");
  revalidatePath("/forms");
  revalidatePath("/forms/audit");

  return { success: true, record };
}

export type AuditLogEntry = {
  id: string;
  auditCode: string;
  agent: string;
  lob: string;
  sublob: string | null;
  reason: string | null;
  type: string;
  businessType: string;
  callDate: string;
  auditDate: string;
  auditor: string | null;
  qualityPct: number;
  finalPct: number;
  grade: string;
  hasFatal: boolean;
  submittedBy: string;
  createdAt: string;
};

function mapAuditSubmission(
  s: Awaited<ReturnType<typeof fetchRecentAuditSubmissions>>[number]
): AuditLogEntry {
  return {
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
  };
}

async function fetchRecentAuditSubmissions(take = 100) {
  return prisma.auditSubmission.findMany({
    include: {
      submittedBy: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function getAuditLogs(limit = 100) {
  await requireAuth();

  const submissions = await fetchRecentAuditSubmissions(limit);

  return {
    total: submissions.length,
    submissions: submissions.map(mapAuditSubmission),
  };
}

async function fetchDashboardAuditRecords() {
  return prisma.auditSubmission.findMany({
    select: {
      id: true,
      agent: true,
      supervisor: true,
      auditor: true,
      lob: true,
      type: true,
      callDate: true,
      qualityPct: true,
      finalPct: true,
      hasFatal: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getDashboardAuditData() {
  await requireAuth();

  const submissions = await fetchDashboardAuditRecords();

  return {
    records: submissions.map((s) => ({
      id: s.id,
      agent: s.agent,
      supervisor: s.supervisor,
      auditor: s.auditor,
      lob: s.lob,
      type: s.type,
      callDate: s.callDate,
      qualityPct: s.qualityPct,
      finalPct: s.finalPct,
      hasFatal: s.hasFatal,
    })),
    fetchedAt: new Date().toISOString(),
  };
}

export type DashboardAuditData = Awaited<ReturnType<typeof getDashboardAuditData>>;

export async function previewAuditScore(
  formData: AuditFormData,
  scores: ScoresMap,
  templateId: string
) {
  await requireAuth();
  const template = await getTemplateById(templateId);
  if (!template) {
    return { ok: false as const, error: "Audit template not found." };
  }
  return calculateResults(formData, scores, template);
}
