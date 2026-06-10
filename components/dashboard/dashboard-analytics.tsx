import { cn } from "@/lib/utils";
import type { DashboardAuditData } from "@/lib/actions/audit";

type DashboardAnalyticsProps = {
  data: DashboardAuditData;
};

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

export function DashboardAnalytics({ data }: DashboardAnalyticsProps) {
  const grades = ["Excellent", "Good", "Needs Improvement", "Failed"];

  return (
    <div className="dash-analytics">
      <div className="dash-stats">
        <div className="dash-stat">
          <p className="dash-stat__label">Total audits</p>
          <p className="dash-stat__value">{data.total}</p>
        </div>
        <div className="dash-stat">
          <p className="dash-stat__label">Average score</p>
          <p className="dash-stat__value">{data.avgScore}%</p>
        </div>
        <div className="dash-stat">
          <p className="dash-stat__label">Fatal audits</p>
          <p className="dash-stat__value dash-stat__value--danger">
            {data.fatalCount}
          </p>
        </div>
        <div className="dash-stat dash-stat--wide">
          <p className="dash-stat__label">Grade breakdown</p>
          <div className="dash-grade-bars">
            {grades.map((g) => {
              const count = data.gradeCounts[g] ?? 0;
              const pct =
                data.total > 0 ? Math.round((count / data.total) * 100) : 0;
              return (
                <div key={g} className="dash-grade-bar">
                  <div className="dash-grade-bar__head">
                    <span className={gradeClass(g)}>{g}</span>
                    <span className="dash-grade-bar__count">{count}</span>
                  </div>
                  <div className="dash-grade-bar__track">
                    <div
                      className="dash-grade-bar__fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {data.topAgents.length > 0 && (
        <div className="dash-agents">
          <p className="dash-agents__title">Most audited agents</p>
          <div className="dash-agents__list">
            {data.topAgents.map(([agent, count]) => (
              <span key={agent} className="dash-agents__chip">
                {agent}
                <span className="dash-agents__chip-count">{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="dash-table-section">
        <div className="admin-section-head">
          <div>
            <h2 className="admin-section-head__title">Recent audits</h2>
            <p className="admin-section-head__desc">
              Who was audited, when, why, and the outcome.
            </p>
          </div>
        </div>

        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Agent</th>
                <th>LOB / Reason</th>
                <th>Call date</th>
                <th>Auditor</th>
                <th>Score</th>
                <th>Grade</th>
                <th>Submitted by</th>
                <th>Saved</th>
              </tr>
            </thead>
            <tbody>
              {data.submissions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="ui-table__empty">
                    No audits yet. Complete a form from the Forms section.
                  </td>
                </tr>
              ) : (
                data.submissions.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <code className="ui-code">{row.auditCode}</code>
                    </td>
                    <td>{row.agent}</td>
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
                          row.hasFatal && "dash-score dash-score--fatal"
                        )}
                      >
                        {row.finalPct}%
                      </span>
                    </td>
                    <td>
                      <span className={gradeClass(row.grade)}>{row.grade}</span>
                    </td>
                    <td>{row.submittedBy}</td>
                    <td className="dash-cell-muted">
                      {formatDate(row.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
