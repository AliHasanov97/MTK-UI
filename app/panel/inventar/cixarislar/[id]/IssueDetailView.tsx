"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  UNIT_LABELS,
  getIssue,
  unitFromOrdinal,
  type IssueResponse,
} from "../../../../lib/api/inventory";
import { dateOnly } from "../../../../lib/format";
import { EntityLink, entityHref } from "../../../EntityLinks";
import { formatQuantity } from "../../shared";
import { createErrorMessages } from "../../../shared/errors";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";
const errorMessage = createErrorMessages({
  denied: "Bu sənədə baxmaq üçün icazəniz yoxdur.",
  notFound: "Çıxarış sənədi tapılmadı.",
  statusPrefix: "Məlumat yüklənmədi",
});
export function IssueDetailView({ issueId }: { issueId: string }) {
  const authToken = useAccessToken();
  const [issue, setIssue] = useState<IssueResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authToken) return;
    getIssue(authToken, issueId)
      .then((result) => {
        setIssue(result);
        setError(null);
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, [authToken, issueId]);

  if (!authToken) return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>Çıxarış sənədi alınmadı</h2>
        <p>{error}</p>
        <Link className="panel-btn" href="/panel/inventar/cixarislar">Siyahıya qayıt</Link>
      </div>
    );
  }

  if (!issue) return <p className="panel-page-lead">Çıxarış sənədi yüklənir…</p>;

  return (
    <div className="purchase-detail">
      <div className="purchase-detail-grid">
        <section className="data-table-wrap purchase-detail-card">
          <h2>Ümumi məlumat</h2>
          <dl className="purchase-meta">
            <div><dt>Sənəd nömrəsi</dt><dd>{issue.issueNumber}</dd></div>
            <div><dt>Tarix</dt><dd>{dateOnly(issue.issueDate)}</dd></div>
            <div><dt>Sətir sayı</dt><dd>{issue.lineCount}</dd></div>
            <div><dt>Qeyd</dt><dd>{issue.note || "—"}</dd></div>
          </dl>
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h2>Status</h2>
          <p className="purchase-total">Qeydə alınıb</p>
        </section>
      </div>

      <section className="data-table-wrap purchase-lines">
        <h2>Çıxarış sətirləri</h2>
        {!issue.lines?.length ? (
          <p className="panel-page-lead">Bu sənəd üçün sətir məlumatı yoxdur.</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nomenklatura</th>
                  <th>Ölçü vahidi</th>
                  <th className="vendor-th-amount">Miqdar</th>
                  <th>Qeyd</th>
                </tr>
              </thead>
              <tbody>
                {issue.lines.map((line, index) => (
                  <tr key={line.id || `${line.nomenclatureId}-${index}`}>
                    <td>
                      <EntityLink href={entityHref.nomenclature(line.nomenclatureId)}>
                        {line.nomenclatureName ?? "—"}
                      </EntityLink>
                      {line.nomenclatureCode ? (
                        <span className="vendor-cell-sub">{line.nomenclatureCode}</span>
                      ) : null}
                    </td>
                    <td>{line.unit === null ? "—" : UNIT_LABELS[unitFromOrdinal(line.unit)]}</td>
                    <td className="vendor-amount">
                      <strong>{formatQuantity(line.quantity)}</strong>
                    </td>
                    <td className="ledger-cell-note">{line.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
