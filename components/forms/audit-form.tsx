"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/primitives/button";
import { Field, Input, Label, Select } from "@/components/primitives/field";
import { useToast } from "@/components/primitives/toast";
import { saveAuditSubmission } from "@/lib/actions/audit";
import { calculateResults } from "@/lib/audit/calculate-results";
import { getScoringOptions } from "@/lib/audit/scoring-options";
import { getEffectiveScore } from "@/lib/audit/score-state";
import { getScoreTone, toneClass } from "@/lib/audit/score-visual";
import {
  DEFAULT_INTERACTION_CONFIG,
  DEFAULT_TEMPLATE,
} from "@/lib/audit/seed-data";
import type {
  AuditFormData,
  BusinessType,
  InteractionType,
  ScoresMap,
} from "@/lib/audit/types";
import { cn } from "@/lib/utils";
import { AuditScorePanel } from "@/components/forms/audit-score-panel";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialFormData(): AuditFormData {
  return {
    agent: "",
    supervisor: "",
    auditor: "",
    type: "Call",
    businessType: "Sales",
    callDate: todayISO(),
    auditDate: todayISO(),
    lob: "",
    sublob: "",
    mobile: "",
    reason: "",
    response: "",
  };
}

type AuditFormProps = {
  auditors: string[];
};

export function AuditForm({ auditors }: AuditFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [formData, setFormData] = useState<AuditFormData>(() =>
    createInitialFormData()
  );

  useEffect(() => {
    if (!formData.auditor && auditors.length > 0) {
      setFormData((prev) => ({ ...prev, auditor: auditors[0] }));
    }
  }, [auditors, formData.auditor]);
  const [scores, setScores] = useState<ScoresMap>({});
  const config = DEFAULT_INTERACTION_CONFIG;
  const template = DEFAULT_TEMPLATE;

  const selectableLOBs = useMemo(
    () =>
      config.lobs.filter(
        (lob) => (lob.businessType || "Sales") === formData.businessType
      ),
    [config.lobs, formData.businessType]
  );

  const matchedLOB = useMemo(
    () =>
      config.lobs.find(
        (l) =>
          l.name === formData.lob && l.businessType === formData.businessType
      ),
    [config.lobs, formData.lob, formData.businessType]
  );

  const subLOBs = matchedLOB?.sublobs ?? [];
  const reasons = useMemo(() => {
    if (!matchedLOB || !formData.sublob) return [];
    if (matchedLOB.sublobReasons[formData.sublob]) {
      return matchedLOB.sublobReasons[formData.sublob];
    }
    return matchedLOB.reasons ?? [];
  }, [matchedLOB, formData.sublob]);

  const updateForm = useCallback((patch: Partial<AuditFormData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleBusinessType = (businessType: BusinessType) => {
    updateForm({ businessType, lob: "", sublob: "", reason: "" });
  };

  const handleLOB = (lob: string) => {
    updateForm({ lob, sublob: "", reason: "" });
  };

  const handleSubLOB = (sublob: string) => {
    updateForm({ sublob });
  };

  const handleScore = (paramId: string, value: string) => {
    setScores((prev) => ({ ...prev, [paramId]: value }));
  };

  const handleResetScores = () => {
    setScores({});
  };

  const handleCalculate = () => {
    const calc = calculateResults(formData, scores, template);
    if (!calc.ok) {
      toast(calc.error, "error");
      return;
    }
    const { record } = calc;
    const label =
      record.totalMax === 0 && !record.hasFatal
        ? "Rate scoring parameters to compute quality %"
        : `${record.finalPct}% — ${record.grade}`;
    toast(`Score calculated: ${label}`);
  };

  const handleSave = () => {
    startTransition(async () => {
      const calc = calculateResults(formData, scores, template);
      if (!calc.ok) {
        toast(calc.error, "error");
        return;
      }

      const res = await saveAuditSubmission(formData, scores);
      if ("error" in res && res.error) {
        toast(res.error, "error");
        return;
      }

      toast("Audit saved successfully");
      router.push("/dashboard");
      router.refresh();
    });
  };

  const scoringParamCount = useMemo(
    () =>
      template.sections
        .filter((s) => !s.isFatal)
        .reduce((n, s) => n + s.params.length, 0),
    [template.sections]
  );

  const ratedScoringCount = useMemo(() => {
    let count = 0;
    for (const sec of template.sections) {
      if (sec.isFatal) continue;
      for (const param of sec.params) {
        const val = getEffectiveScore(scores, param.id, false);
        if (val !== "NA") count++;
      }
    }
    return count;
  }, [scores, template.sections]);

  const canCalculate = Boolean(formData.agent && formData.lob);

  const liveResult = useMemo(() => {
    if (!canCalculate) return null;
    const calc = calculateResults(formData, scores, template);
    return calc.ok ? calc.record : null;
  }, [canCalculate, formData, scores, template]);

  return (
    <div className="audit-form-page audit-form-page--fixed-aside">
      <div className="audit-form-page__chrome">
        <div className="audit-form-page__inner">
      <header className="audit-form__toolbar">
        <div className="audit-form__toolbar-left">
          <p className="audit-form__toolbar-hint">
            Active template:{" "}
            <strong className="audit-form__toolbar-template">{template.name}</strong>
            <span className="audit-form__toolbar-sep">·</span>
            Carefully select all parameters to generate a quality score.
          </p>
        </div>
        <div className="audit-form__toolbar-actions">
          <Button variant="ghost" size="sm" onClick={handleResetScores}>
            Reset
          </Button>
          <Button variant="secondary" size="sm" onClick={handleCalculate}>
            Calculate Score
          </Button>
          <Button size="sm" onClick={handleSave} disabled={pending}>
            {pending ? "Saving…" : "Save to History"}
          </Button>
        </div>
      </header>
        </div>
      </div>

      <div className="audit-form-page__workspace">
        <div className="audit-form-scroll">
          <div className="audit-form-page__inner">
        <div className="audit-form">
          <section className="audit-panel">
            <header className="audit-panel__head">
              <span className="audit-panel__step">01</span>
              <div className="audit-panel__head-main">
                <div className="audit-panel__head-row">
                  <h2 className="audit-panel__title">Interaction Details</h2>
                </div>
              </div>
            </header>

            <div className="audit-panel__body">
              <div className="audit-grid">
                <Field className="audit-field">
                  <Label htmlFor="agent">
                    Agent Name <span className="audit-required">*</span>
                  </Label>
                  <Select
                    id="agent"
                    className="audit-control"
                    value={formData.agent}
                    onChange={(e) => updateForm({ agent: e.target.value })}
                  >
                    <option value="">Select Agent</option>
                    {config.agents.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="supervisor">Supervisor Name</Label>
                  <Select
                    id="supervisor"
                    className="audit-control"
                    value={formData.supervisor}
                    onChange={(e) =>
                      updateForm({ supervisor: e.target.value })
                    }
                  >
                    <option value="">Select Supervisor</option>
                    {config.supervisors.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field className="audit-field">
                  <Label>Interaction Type</Label>
                  <div className="audit-segment">
                    {(["Call", "Chat"] as InteractionType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={cn(
                          "audit-segment__btn",
                          formData.type === t && "audit-segment__btn--active"
                        )}
                        onClick={() => updateForm({ type: t })}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field className="audit-field">
                  <Label>Type (Sales/Support)</Label>
                  <div className="audit-segment">
                    {(["Sales", "Support"] as BusinessType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={cn(
                          "audit-segment__btn",
                          formData.businessType === t &&
                            "audit-segment__btn--active"
                        )}
                        onClick={() => handleBusinessType(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="callDate">Call Date</Label>
                  <Input
                    id="callDate"
                    className="audit-control"
                    type="date"
                    value={formData.callDate}
                    onChange={(e) => updateForm({ callDate: e.target.value })}
                  />
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="auditDate">Audit Date</Label>
                  <Input
                    id="auditDate"
                    className="audit-control"
                    type="date"
                    value={formData.auditDate}
                    onChange={(e) => updateForm({ auditDate: e.target.value })}
                  />
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="auditor">Quality Auditor</Label>
                  <Select
                    id="auditor"
                    className="audit-control"
                    value={formData.auditor}
                    onChange={(e) => updateForm({ auditor: e.target.value })}
                  >
                    <option value="">Select Auditor</option>
                    {auditors.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="lob">
                    LOB <span className="audit-required">*</span>
                  </Label>
                  <Select
                    id="lob"
                    className="audit-control"
                    value={formData.lob}
                    onChange={(e) => handleLOB(e.target.value)}
                  >
                    <option value="">Select LOB</option>
                    {selectableLOBs.map((l) => (
                      <option
                        key={`${l.businessType}-${l.name}`}
                        value={l.name}
                      >
                        {l.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="sublob">Sub-LOB</Label>
                  <Select
                    id="sublob"
                    className="audit-control"
                    value={formData.sublob}
                    disabled={!formData.lob}
                    onChange={(e) => handleSubLOB(e.target.value)}
                  >
                    <option value="">Select Sub-LOB</option>
                    {subLOBs.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field className="audit-field audit-field--wide">
                  <Label htmlFor="mobile">Mobile Number</Label>
                  <Input
                    id="mobile"
                    className="audit-control"
                    placeholder="Phone number or CRM URL"
                    value={formData.mobile}
                    onChange={(e) => updateForm({ mobile: e.target.value })}
                  />
                </Field>

                <Field className="audit-field">
                  <Label htmlFor="reason">Reason for Call</Label>
                  <Select
                    id="reason"
                    className="audit-control"
                    value={formData.reason}
                    disabled={!formData.sublob}
                    onChange={(e) => updateForm({ reason: e.target.value })}
                  >
                    <option value="">Select Reason</option>
                    {reasons.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field className="audit-field audit-field--span">
                  <Label htmlFor="response">Agent&apos;s Response</Label>
                  <textarea
                    id="response"
                    className="audit-control audit-textarea"
                    rows={2}
                    placeholder="Briefly describe the outcome..."
                    value={formData.response}
                    onChange={(e) => updateForm({ response: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </section>

          {template.sections.map((section, index) => {
            const sectionMax = section.params.reduce((sum, p) => sum + p.max, 0);
            const sectionRated = section.isFatal
              ? section.params.filter(
                  (p) => getEffectiveScore(scores, p.id, true) === "Y"
                ).length
              : section.params.filter(
                  (p) => getEffectiveScore(scores, p.id, false) !== "NA"
                ).length;

            return (
              <section
                key={section.id}
                className={cn(
                  "audit-panel",
                  sectionRated > 0 && "audit-panel--rated"
                )}
              >
                <header className="audit-panel__head">
                  <span className="audit-panel__step">
                    {String(index + 2).padStart(2, "0")}
                  </span>
                  <div className="audit-panel__head-main">
                    <div className="audit-panel__head-row">
                      <h2 className="audit-panel__title">{section.name}</h2>
                      {section.isFatal ? (
                        <span className="audit-panel__tag audit-panel__tag--fatal">
                          Fatal
                        </span>
                      ) : (
                        <span className="audit-panel__tag">
                          MAX: {sectionMax} PTS
                        </span>
                      )}
                    </div>
                  </div>
                </header>

                <div className="audit-score-list">
                  <div className="audit-score-list__head">
                    <span>Parameter</span>
                    <span>Score</span>
                  </div>
                  {section.params.map((param) => {
                    const options = getScoringOptions(
                      param.scoring,
                      param.max,
                      param
                    );
                    const current = getEffectiveScore(
                      scores,
                      param.id,
                      section.isFatal
                    );
                    const tone = getScoreTone(
                      current,
                      param.scoring,
                      param.max,
                      section.isFatal
                    );
                    const isRated =
                      section.isFatal || current !== "NA";

                    return (
                      <div
                        key={param.id}
                        className={cn(
                          "audit-score-row",
                          toneClass(tone, "audit-score-row"),
                          isRated && tone !== "na" && "audit-score-row--active"
                        )}
                      >
                        <div className="audit-score-row__info">
                          <span className="audit-score-row__name">
                            {param.name}
                            {param.max > 0 && (
                              <span className="audit-score-row__max-inline">
                                {" "}
                                (max {param.max})
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="audit-score-row__field">
                          <span className="audit-score-row__field-label">
                            Score
                          </span>
                          <Select
                            className={cn(
                              "audit-control audit-score-row__select",
                              toneClass(tone, "audit-control")
                            )}
                            value={current}
                            onChange={(e) =>
                              handleScore(param.id, e.target.value)
                            }
                          >
                            {options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <div className="audit-form__footer">
            <Button size="md" onClick={handleCalculate}>
              Generate Quality Output
            </Button>
          </div>
        </div>
          </div>
        </div>

        <AuditScorePanel
          result={liveResult}
          ratedCount={ratedScoringCount}
          totalScoringParams={scoringParamCount}
          canCalculate={canCalculate}
          fixed
        />
      </div>
    </div>
  );
}
