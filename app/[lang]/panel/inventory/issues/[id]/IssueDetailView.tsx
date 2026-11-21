"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  getIssue,
  unitFromOrdinal,
  type IssueResponse,
} from "../../../../lib/api/inventory";
import { EntityLink, entityHref } from "../../../EntityLinks";
import { useUnitLabel } from "../../../shared/useUnitLabel";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";
export function IssueDetailView({ issueId }: { issueId: string }) {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const unitLabel = useUnitLabel();
  const fmt = usePanelFormat();
  const authToken = useAccessToken();
  const errorMessage = useErrorMessages({
    denied: t("issueDetail.errorDenied"),
    notFound: t("issueDetail.errorNotFound"),
    statusPrefix: t("issueDetail.statusPrefix"),
  });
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
        <h2>{t("issueDetail.loadFailed")}</h2>
        <p>{error}</p>
        <Link className="panel-btn" href="/panel/inventory/issues">{t("issueDetail.backToList")}</Link>
      </div>
    );
  }

  if (!issue) return <p className="panel-page-lead">{t("issueDetail.loading")}</p>;

  return (
    <div className="purchase-detail">
      <div className="purchase-detail-grid">
        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("issueDetail.generalInfo")}</h2>
          <dl className="purchase-meta">
            <div><dt>{t("fields.issueNumber")}</dt><dd>{issue.issueNumber}</dd></div>
            <div><dt>{tc("date")}</dt><dd>{fmt.date(issue.issueDate)}</dd></div>
            <div><dt>{t("fields.lineCount")}</dt><dd>{issue.lineCount}</dd></div>
            <div><dt>{tc("notes")}</dt><dd>{issue.note || tc("emptyValue")}</dd></div>
          </dl>
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("issueDetail.status")}</h2>
          <p className="purchase-total">{t("issueDetail.registered")}</p>
        </section>
      </div>

      <section className="data-table-wrap purchase-lines">
        <h2>{t("issueDetail.linesTitle")}</h2>
        {!issue.lines?.length ? (
          <p className="panel-page-lead">{t("issueDetail.noLines")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("fields.nomenclature")}</th>
                  <th>{t("fields.unit")}</th>
                  <th className="vendor-th-amount">{tc("quantity")}</th>
                  <th>{tc("notes")}</th>
                </tr>
              </thead>
              <tbody>
                {issue.lines.map((line, index) => (
                  <tr key={line.id || `${line.nomenclatureId}-${index}`}>
                    <td>
                      <EntityLink href={entityHref.nomenclature(line.nomenclatureId)}>
                        {line.nomenclatureName ?? tc("emptyValue")}
                      </EntityLink>
                      {line.nomenclatureCode ? (
                        <span className="vendor-cell-sub">{line.nomenclatureCode}</span>
                      ) : null}
                    </td>
                    <td>{line.unit === null ? tc("emptyValue") : unitLabel(unitFromOrdinal(line.unit))}</td>
                    <td className="vendor-amount">
                      <strong>{fmt.quantity(line.quantity)}</strong>
                    </td>
                    <td className="ledger-cell-note">{line.notes || tc("emptyValue")}</td>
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
