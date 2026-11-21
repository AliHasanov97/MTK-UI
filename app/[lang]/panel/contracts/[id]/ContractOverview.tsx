"use client";

import { useTranslations } from "next-intl";
import {
  contractStatusFromOrdinal,
  type ContractResponse,
} from "../../../lib/api/contracts";
import { EntityLink, partyHref } from "../../EntityLinks";
import { usePanelFormat } from "../../shared/format";

type ContractStatus = ReturnType<typeof contractStatusFromOrdinal>;

/** Müqavilə detallarının yuxarı hissəsi: əməliyyat düymələri + iki məlumat kartı. */
export function ContractOverview({
  contract,
  canManage,
  busy,
  createdBy,
  onEditDates,
  onActivate,
  onSuspend,
  onTerminate,
  onDelete,
}: {
  contract: ContractResponse;
  canManage: boolean;
  busy: boolean;
  createdBy: string | null;
  onEditDates: () => void;
  onActivate: () => void;
  onSuspend: () => void;
  onTerminate: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("panel.contracts");
  const fmt = usePanelFormat();
  const status: ContractStatus = contractStatusFromOrdinal(contract.status);
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);

  return (
    <>
      {canManage && (
        <div className="form-actions purchase-receive-actions">
          {status !== "Terminated" && (
            <button type="button" className="panel-btn" disabled={busy} onClick={onEditDates}>
              {t("overview.editDates")}
            </button>
          )}
          {(status === "Draft" || status === "Suspended") && (
            <button
              type="button"
              className="panel-btn panel-btn-primary"
              disabled={busy}
              onClick={onActivate}
            >
              {t("overview.activate")}
            </button>
          )}
          {status === "Active" && (
            <button type="button" className="panel-btn" disabled={busy} onClick={onSuspend}>
              {t("overview.suspend")}
            </button>
          )}
          {status !== "Terminated" && (
            <button
              type="button"
              className="panel-btn panel-btn-danger"
              disabled={busy}
              onClick={onTerminate}
            >
              {t("overview.terminate")}
            </button>
          )}
          {status !== "Active" && (
            <button
              type="button"
              className="panel-btn panel-btn-danger"
              disabled={busy}
              onClick={onDelete}
            >
              {t("overview.delete")}
            </button>
          )}
        </div>
      )}

      <div className="purchase-detail-grid">
        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("overview.generalInfo")}</h2>
          <dl className="purchase-meta">
            <div>
              <dt>{t("overview.number")}</dt>
              <dd>{contract.number}</dd>
            </div>
            <div>
              <dt>{contract.customerId ? t("party.customer") : t("party.vendor")}</dt>
              <dd>
                <EntityLink href={partyHref(contract)} fallback={t("overview.partyNotFound")}>
                  {contract.vendorName ?? contract.customerName}
                </EntityLink>
              </dd>
            </div>
            <div>
              <dt>{t("overview.term")}</dt>
              <dd>
                {fmt.date(contract.startDate)} — {fmt.date(contract.endDate)}
              </dd>
            </div>
            <div>
              <dt>{t("columns.status")}</dt>
              <dd>
                <strong
                  className={
                    contract.isActive ? "owner-balance-tag-credit" : "owner-balance-tag-debt"
                  }
                >
                  {statusLabel(status)}
                </strong>
                {contract.isExpired && status === "Active" && (
                  <span className="panel-role-tag panel-role-tag-inactive" style={{ marginLeft: 6 }}>
                    {t("expiredInline")}
                  </span>
                )}
              </dd>
            </div>
            <div className="transaction-document-description">
              <dt>{t("overview.note")}</dt>
              <dd>{contract.note || "—"}</dd>
            </div>
          </dl>
          {createdBy && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
              {t("overview.executedBy")}: <strong>{createdBy}</strong>
            </p>
          )}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("overview.monthlyLoad")}</h2>
          <p className="purchase-total">{fmt.money(contract.monthlyAmount)}</p>
          <dl className="purchase-meta" style={{ marginTop: 16 }}>
            <div>
              <dt>{t("overview.periodTotal")}</dt>
              <dd>{fmt.money(contract.totalAmount)}</dd>
            </div>
            <div>
              <dt>{t("overview.serviceCount")}</dt>
              <dd>{contract.services.length}</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
