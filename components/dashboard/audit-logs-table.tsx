"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Field, Input, Label, Select } from "@/components/primitives/field";
import { cn } from "@/lib/utils";
import type { AuditLogEntry } from "@/lib/actions/audit";

type AuditLogsTableProps = {
  submissions: AuditLogEntry[];
  showSectionHead?: boolean;
  enableFilters?: boolean;
};

type ScorePreset = "all" | "90+" | "75-89" | "50-74" | "1-49" | "0";

const SCORE_PRESETS: { value: ScorePreset; label: string; min: number; max: number }[] =
  [
    { value: "all", label: "All scores", min: 0, max: 100 },
    { value: "90+", label: "90%+", min: 90, max: 100 },
    { value: "75-89", label: "75–89%", min: 75, max: 89 },
    { value: "50-74", label: "50–74%", min: 50, max: 74 },
    { value: "1-49", label: "Below 50%", min: 1, max: 49 },
    { value: "0", label: "0% (Fatal)", min: 0, max: 0 },
  ];

const GRADES = ["Excellent", "Good", "Needs Improvement", "Failed"] as const;

function gradeClass(grade: string) {
  if (grade === "Failed") return "dash-grade dash-grade--failed";
  if (grade === "Excellent") return "dash-grade dash-grade--excellent";
  if (grade === "Good") return "dash-grade dash-grade--good";
  return "dash-grade dash-grade--needs";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function matchesSearch(row: AuditLogEntry, query: string) {
  if (!query.trim()) return true;
  const q = query.trim().toLowerCase();
  const haystack = [
    row.auditCode,
    row.agent,
    row.lob,
    row.sublob,
    row.reason,
    row.auditor,
    row.grade,
    row.type,
    row.businessType,
    String(row.finalPct),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function matchesScore(row: AuditLogEntry, preset: ScorePreset) {
  const range = SCORE_PRESETS.find((p) => p.value === preset) ?? SCORE_PRESETS[0];
  return row.finalPct >= range.min && row.finalPct <= range.max;
}

export function AuditLogsTable({
  submissions,
  showSectionHead = true,
  enableFilters = true,
}: AuditLogsTableProps) {
  const [search, setSearch] = useState("");
  const [scorePreset, setScorePreset] = useState<ScorePreset>("all");
  const [grade, setGrade] = useState("");
  const [type, setType] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [lob, setLob] = useState("");

  const lobs = useMemo(
    () => [...new Set(submissions.map((s) => s.lob))].sort(),
    [submissions]
  );

  const filtered = useMemo(() => {
    return submissions.filter((row) => {
      if (!matchesSearch(row, search)) return false;
      if (!matchesScore(row, scorePreset)) return false;
      if (grade && row.grade !== grade) return false;
      if (type && row.type !== type) return false;
      if (businessType && row.businessType !== businessType) return false;
      if (lob && row.lob !== lob) return false;
      return true;
    });
  }, [submissions, search, scorePreset, grade, type, businessType, lob]);

  const hasActiveFilters =
    search.trim() !== "" ||
    scorePreset !== "all" ||
    grade !== "" ||
    type !== "" ||
    businessType !== "" ||
    lob !== "";

  const clearFilters = () => {
    setSearch("");
    setScorePreset("all");
    setGrade("");
    setType("");
    setBusinessType("");
    setLob("");
  };

  const resultLabel =
    submissions.length === 0
      ? "Saved audits will appear here after you complete a form."
      : hasActiveFilters
        ? `Showing ${filtered.length} of ${submissions.length} audit${
            submissions.length === 1 ? "" : "s"
          }.`
        : `Showing ${submissions.length} most recent saved audit${
            submissions.length === 1 ? "" : "s"
          }.`;

  return (
    <div className="audit-logs">
      {showSectionHead && (
        <div className="audit-logs__head">
          <div>
            <h2 className="audit-logs__title">Recent audits</h2>
            <p className="audit-logs__desc">{resultLabel}</p>
          </div>
          <Link href="/forms/audit" className="ui-btn ui-btn--primary ui-btn--sm">
            New audit
          </Link>
        </div>
      )}

      {enableFilters && submissions.length > 0 && (
        <div className="audit-logs__filters">
          <Field className="audit-logs__filter audit-logs__filter--search">
            <Label htmlFor="audit-logs-search" className="audit-logs__filter-label">
              Search
            </Label>
            <div className="audit-logs__search-wrap">
              <Search size={16} className="audit-logs__search-icon" aria-hidden />
              <Input
                id="audit-logs-search"
                className="audit-logs__search-input"
                placeholder="Agent, ID, LOB, reason, auditor…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </Field>

          <Field className="audit-logs__filter">
            <Label htmlFor="audit-logs-score" className="audit-logs__filter-label">
              Score %
            </Label>
            <Select
              id="audit-logs-score"
              value={scorePreset}
              onChange={(e) => setScorePreset(e.target.value as ScorePreset)}
            >
              {SCORE_PRESETS.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field className="audit-logs__filter">
            <Label htmlFor="audit-logs-grade" className="audit-logs__filter-label">
              Grade
            </Label>
            <Select
              id="audit-logs-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            >
              <option value="">All grades</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </Field>

          <Field className="audit-logs__filter">
            <Label htmlFor="audit-logs-type" className="audit-logs__filter-label">
              Type
            </Label>
            <Select
              id="audit-logs-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All types</option>
              <option value="Call">Call</option>
              <option value="Chat">Chat</option>
            </Select>
          </Field>

          <Field className="audit-logs__filter">
            <Label
              htmlFor="audit-logs-business"
              className="audit-logs__filter-label"
            >
              Business
            </Label>
            <Select
              id="audit-logs-business"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
            >
              <option value="">All</option>
              <option value="Sales">Sales</option>
              <option value="Support">Support</option>
            </Select>
          </Field>

          <Field className="audit-logs__filter">
            <Label htmlFor="audit-logs-lob" className="audit-logs__filter-label">
              LOB
            </Label>
            <Select
              id="audit-logs-lob"
              value={lob}
              onChange={(e) => setLob(e.target.value)}
            >
              <option value="">All LOBs</option>
              {lobs.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>

          {hasActiveFilters && (
            <button
              type="button"
              className="audit-logs__clear"
              onClick={clearFilters}
            >
              <X size={14} aria-hidden />
              Clear
            </button>
          )}
        </div>
      )}

      {!showSectionHead && enableFilters && submissions.length > 0 && (
        <p className="audit-logs__result-count">{resultLabel}</p>
      )}

      <div className="ui-table-wrap audit-logs__table-wrap">
        <table className="ui-table audit-logs__table">
          <thead>
            <tr>
              <th>Audit ID</th>
              <th>Agent</th>
              <th>Type</th>
              <th>LOB / Reason</th>
              <th>Call date</th>
              <th>Auditor</th>
              <th>Score</th>
              <th>Grade</th>
              <th>Saved</th>
            </tr>
          </thead>
          <tbody>
            {submissions.length === 0 ? (
              <tr>
                <td colSpan={9} className="ui-table__empty">
                  No audits yet.{" "}
                  <Link href="/forms/audit" className="audit-logs__empty-link">
                    Start your first audit
                  </Link>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="ui-table__empty">
                  No audits match your filters.{" "}
                  <button
                    type="button"
                    className="audit-logs__empty-link"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <code className="ui-code">{row.auditCode}</code>
                  </td>
                  <td className="audit-logs__agent">{row.agent}</td>
                  <td>
                    <span className="audit-logs__type">
                      {row.type}
                      <span className="audit-logs__type-meta">
                        {row.businessType}
                      </span>
                    </span>
                  </td>
                  <td>
                    <div className="dash-cell-stack">
                      <span>{row.lob}</span>
                      {row.sublob && (
                        <span className="dash-cell-muted">{row.sublob}</span>
                      )}
                      {row.reason && (
                        <span className="dash-cell-muted">{row.reason}</span>
                      )}
                    </div>
                  </td>
                  <td>{row.callDate}</td>
                  <td>{row.auditor ?? "—"}</td>
                  <td>
                    <span
                      className={cn(
                        "audit-logs__score",
                        row.hasFatal && "dash-score dash-score--fatal"
                      )}
                    >
                      {row.finalPct}%
                    </span>
                  </td>
                  <td>
                    <span className={gradeClass(row.grade)}>{row.grade}</span>
                  </td>
                  <td className="dash-cell-muted">{formatDate(row.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
