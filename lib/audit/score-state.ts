import type { AuditTemplate, ScoresMap } from "@/lib/audit/types";

/** CMM fatal params default to Y (compliance) per form_readme §4.5 */
export function buildDefaultScores(template: AuditTemplate): ScoresMap {
  const scores: ScoresMap = {};
  for (const sec of template.sections) {
    if (!sec.isFatal) continue;
    for (const param of sec.params) {
      scores[param.id] = "Y";
    }
  }
  return scores;
}

export function getEffectiveScore(
  scores: ScoresMap,
  paramId: string,
  isFatal: boolean
): string {
  const raw = scores[paramId];
  if (raw !== undefined && raw !== "") {
    return raw;
  }
  return isFatal ? "Y" : "NA";
}
