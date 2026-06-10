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
  if (param.points?.Y !== undefined) return String(param.points.Y);
  return String(param.max);
}

assert(DEFAULT_TEMPLATE.name === "Standard Call / Chat Audit", "template name");
assert(DEFAULT_TEMPLATE.sections.length === 5, "5 sections");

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

const salesSection = DEFAULT_TEMPLATE.sections.find(
  (s) => s.name === "Sales $ Compliance"
);
assert(!!salesSection && salesSection.params.length === 1, "Sales $ Compliance");

const cmmSection = DEFAULT_TEMPLATE.sections.find((s) => s.isFatal);
assert(cmmSection?.params.length === 3, "3 CMM parameters");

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
  supervisor: "",
  auditor: "Belina",
  type: "Call" as const,
  businessType: "Sales" as const,
  callDate: "2026-01-01",
  auditDate: "2026-01-01",
  lob: "CORE LOB",
  sublob: "",
  mobile: "",
  reason: "",
  response: "",
};

const perfectScores: Record<string, string> = {};
for (const sec of DEFAULT_TEMPLATE.sections) {
  for (const p of sec.params) {
    perfectScores[p.id] = bestScoreValue(p, sec.isFatal);
  }
}

const perfect = calculateResults(form, perfectScores, DEFAULT_TEMPLATE);
assert(perfect.ok && perfect.record.qualityPct === 97, "best-option score 97%");
assert(perfect.ok && perfect.record.finalPct === 97, "no fatal at 97%");

const cmm = { ...perfectScores, "p-rude": "N" };
const failed = calculateResults(form, cmm, DEFAULT_TEMPLATE);
assert(failed.ok && failed.record.hasFatal, "CMM fatal");

const taggingFail = { ...perfectScores, "p-correcttagging": "0" };
const taggingResult = calculateResults(form, taggingFail, DEFAULT_TEMPLATE);
assert(taggingResult.ok && taggingResult.record.hasFatal, "tagging N fatal");

const beFail = { ...perfectScores, "p-correct": "BE" };
const beResult = calculateResults(form, beFail, DEFAULT_TEMPLATE);
assert(beResult.ok && beResult.record.hasFatal, "BE resolution fatal");

const greetingOpts = getScoringOptions("Y/N/NA", 3, {
  points: { Y: 2, N: 0 },
});
assert(greetingOpts[0].label === "Y — 2", "partial Y label");

const profOpts = getScoringOptions("EE/ME/BE/NA", 4, {
  points: { EE: 4, ME: 3, BE: 0 },
});
assert(profOpts[1].label === "ME — 3", "custom ME label");

if (errors.length) {
  console.error("VERIFICATION FAILED:\n", errors.join("\n"));
  process.exit(1);
}

console.log("All spreadsheet rubric checks passed.");
