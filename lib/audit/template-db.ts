import { cache } from "react";
import type { FormTemplate } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_TEMPLATE } from "@/lib/audit/seed-data";
import type { AuditSection, AuditTemplate } from "@/lib/audit/types";

export function rowToAuditTemplate(row: FormTemplate): AuditTemplate {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    lob: row.lob,
    description: row.description,
    isDefault: row.isDefault,
    sections: row.sections as AuditSection[],
  };
}

/** Once per request — avoids duplicate upserts when many template helpers run in parallel. */
export const ensureDefaultTemplate = cache(async (): Promise<void> => {
  await prisma.formTemplate.upsert({
    where: { id: DEFAULT_TEMPLATE.id },
    create: {
      id: DEFAULT_TEMPLATE.id,
      name: DEFAULT_TEMPLATE.name,
      type: DEFAULT_TEMPLATE.type,
      lob: DEFAULT_TEMPLATE.lob,
      description: DEFAULT_TEMPLATE.description ?? "",
      isDefault: true,
      sections: DEFAULT_TEMPLATE.sections,
    },
    update: {},
  });
});
