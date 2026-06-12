import type { AuditFormData } from "@/lib/audit/types";

const REQUIRED_FIELDS: {
  key: keyof AuditFormData;
  label: string;
}[] = [
  { key: "agent", label: "Agent Name" },
  { key: "supervisor", label: "Supervisor Name" },
  { key: "callDate", label: "Call Date" },
  { key: "auditDate", label: "Audit Date" },
  { key: "auditor", label: "Quality Auditor" },
  { key: "lob", label: "LOB" },
  { key: "sublob", label: "Sub-LOB" },
  { key: "mobile", label: "Mobile Number" },
  { key: "reason", label: "Reason for Call" },
  { key: "response", label: "Agent's Response" },
];

export function validateInteractionDetails(
  formData: AuditFormData
): string | null {
  for (const { key, label } of REQUIRED_FIELDS) {
    const value = formData[key];
    if (typeof value !== "string" || !value.trim()) {
      return `${label} is required.`;
    }
  }
  return null;
}

export function isInteractionDetailsComplete(formData: AuditFormData): boolean {
  return validateInteractionDetails(formData) === null;
}
