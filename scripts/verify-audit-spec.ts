import { calculateResults } from "../lib/audit/calculate-results";
import {
  DEFAULT_INTERACTION_CONFIG,
  DEFAULT_TEMPLATE,
} from "../lib/audit/seed-data";
import { getScoringOptions } from "../lib/audit/scoring-options";
import type { AuditParameter } from "../lib/audit/types";

const errors: string[] = [];

function assert(cond: boolean, msg: string) {
  if (!cond) errors.push(msg);
}

function bestScoreValue(param: AuditParameter, isFatal: boolean): string {
  if (isFatal) return "Y";
  if (param.scoring === "EE/ME/BE/NA") return "EE";
  if (
    param.scoring === "Y/Fatal/NA" ||
    param.scoring === "Y/N/NA" ||
    param.scoring === "Y/N/Fatal/NA"
  ) {
    return String(param.points?.Y ?? param.max);
  }
  return String(param.max);
}

assert(DEFAULT_TEMPLATE.name === "Standard Call / Chat Audit", "template name");
assert(DEFAULT_TEMPLATE.sections.length === 6, "6 sections");

const paramCount = DEFAULT_TEMPLATE.sections.reduce(
  (n, s) => n + s.params.length,
  0
);
assert(paramCount === 23, `23 parameters (got ${paramCount})`);

const scoringMax = DEFAULT_TEMPLATE.sections
  .filter((s) => !s.isFatal)
  .flatMap((s) => s.params)
  .reduce((n, p) => n + p.max, 0);
assert(scoringMax === 100, `max score 100 (got ${scoringMax})`);

const dispositionSection = DEFAULT_TEMPLATE.sections.find(
  (s) => s.name === "Disposition"
);
assert(
  !!dispositionSection && dispositionSection.params.length === 2,
  "Disposition section"
);

const callComplianceSection = DEFAULT_TEMPLATE.sections.find(
  (s) => s.name === "Call Compliance"
);
assert(
  !!callComplianceSection && callComplianceSection.params.length === 3,
  "Call Compliance (Greeting, Permission, Closing)"
);

const salesSection = DEFAULT_TEMPLATE.sections.find(
  (s) => s.name === "Sales $ Compliance"
);
assert(!!salesSection && salesSection.params.length === 1, "Sales $ Compliance");

const cmmSection = DEFAULT_TEMPLATE.sections.find(
  (s) => s.name === "CMM Compliance"
);
assert(
  !!cmmSection && cmmSection.params.length === 3 && !cmmSection.isFatal,
  "CMM Compliance (informational)"
);

assert(DEFAULT_INTERACTION_CONFIG.agents.length === 14, "14 agents");
assert(DEFAULT_INTERACTION_CONFIG.auditors[0] === "Belina", "auditor Belina");
assert(DEFAULT_INTERACTION_CONFIG.lobs.length === 10, "10 LOBs");

const coreLob = DEFAULT_INTERACTION_CONFIG.lobs.find(
  (l) => l.name === "CORE LOB" && l.businessType === "Sales"
);
assert(!!coreLob?.reasons?.length, "CORE LOB has LOB-level reasons");
assert(
  Boolean(
    coreLob?.sublobReasons["Account Management"]?.includes("C-Login Issues")
  ),
  "sublob reasons"
);

const form = {
  agent: "Test",
  supervisor: "Manali Jadhav",
  auditor: "Belina",
  type: "Call" as const,
  businessType: "Sales" as const,
  callDate: "2026-01-01",
  auditDate: "2026-01-01",
  lob: "CORE LOB",
  sublob: "Account Management",
  mobile: "9800000000",
  reason: "C-Login Issues",
  response: "Issue resolved.",
};

const perfectScores: Record<string, string> = {};
for (const sec of DEFAULT_TEMPLATE.sections) {
  for (const p of sec.params) {
    perfectScores[p.id] = bestScoreValue(p, sec.isFatal);
  }
}

const perfect = calculateResults(form, perfectScores, DEFAULT_TEMPLATE);
assert(perfect.ok && perfect.record.qualityPct === 100, "best-option score 100%");
assert(perfect.ok && perfect.record.finalPct === 100, "no fatal at 100%");

const cmm = { ...perfectScores, "p-rude": "N" };
const cmmResult = calculateResults(form, cmm, DEFAULT_TEMPLATE);
assert(
  cmmResult.ok &&
    !cmmResult.record.hasFatal &&
    cmmResult.record.finalPct === 100,
  "CMM does not affect score"
);

const taggingFail = { ...perfectScores, "p-correcttagging": "Fatal" };
const taggingResult = calculateResults(form, taggingFail, DEFAULT_TEMPLATE);
assert(taggingResult.ok && taggingResult.record.hasFatal, "tagging fatal");

const correctFail = { ...perfectScores, "p-correct": "Fatal" };
const correctResult = calculateResults(form, correctFail, DEFAULT_TEMPLATE);
assert(correctResult.ok && correctResult.record.hasFatal, "correct resolution fatal");

const completeFail = { ...perfectScores, "p-complete": "Fatal" };
const completeResult = calculateResults(form, completeFail, DEFAULT_TEMPLATE);
assert(completeResult.ok && completeResult.record.hasFatal, "complete resolution fatal");

const greetingOpts = getScoringOptions("Y/N/NA", 3, {
  points: { Y: 3, N: 0 },
});
assert(greetingOpts[0].label === "Y — 3", "Y matches max for Greeting");

const profOpts = getScoringOptions("EE/ME/BE/NA", 4, {
  points: { EE: 4, ME: 3, BE: 0 },
});
assert(profOpts[1].label === "ME — 3", "custom ME label");

const yFatalOpts = getScoringOptions("Y/Fatal/NA", 10, { points: { Y: 10 } });
assert(
  yFatalOpts.map((o) => o.label).join("|") === "Y — 10|FATAL-0|N/A",
  "Y/Fatal/NA options use FATAL-0 label"
);

if (errors.length) {
  console.error("VERIFICATION FAILED:\n", errors.join("\n"));
  process.exit(1);
}

console.log("All spreadsheet rubric checks passed.");
