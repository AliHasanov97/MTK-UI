"use client";

import {
  CONTRACT_STATUS_LABELS,
  contractStatusFromOrdinal,
  type ContractResponse,
} from "../../../lib/api/contracts";
import { EntityLink, partyHref } from "../../EntityLinks";

const dateOnly = (iso: string) => iso.slice(0, 10);
const money = (n: number) => `${n.toFixed(2)} ₼`;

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
  const status: ContractStatus = contractStatusFromOrdinal(contract.status);

  return (
    <>
      {canManage && (
        <div className="form-actions purchase-receive-actions">
          {status !== "Terminated" && (
            <button type="button" className="panel-btn" disabled={busy} onClick={onEditDates}>
              Müddəti/qeydi dəyiş
            </button>
          )}
          {(status === "Draft" || status === "Suspended") && (
            <button
              type="button"
              className="panel-btn panel-btn-primary"
              disabled={busy}
              onClick={onActivate}
            >
              Aktivləşdir
            </button>
          )}
          {status === "Active" && (
            <button type="button" className="panel-btn" disabled={busy} onClick={onSuspend}>
              Dayandır
            </button>
          )}
          {status !== "Terminated" && (
            <button
              type="button"
              className="panel-btn panel-btn-danger"
              disabled={busy}
              onClick={onTerminate}
            >
              Ləğv et
            </button>
          )}
          {status !== "Active" && (
            <button
              type="button"
              className="panel-btn panel-btn-danger"
              disabled={busy}
              onClick={onDelete}
            >
              Sil
            </button>
          )}
        </div>
      )}

      <div className="purchase-detail-grid">
        <section className="data-table-wrap purchase-detail-card">
          <h2>Ümumi məlumat</h2>
          <dl className="purchase-meta">
            <div>
              <dt>Nömrə</dt>
              <dd>{contract.number}</dd>
            </div>
            <div>
              <dt>{contract.customerId ? "Müştəri" : "Tədarükçü"}</dt>
              <dd>
                <EntityLink href={partyHref(contract)} fallback="Tərəf tapılmadı">
                  {contract.vendorName ?? contract.customerName}
                </EntityLink>
              </dd>
            </div>
            <div>
              <dt>Müddət</dt>
              <dd>
                {dateOnly(contract.startDate)} — {dateOnly(contract.endDate)}
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <strong
                  className={
                    contract.isActive ? "owner-balance-tag-credit" : "owner-balance-tag-debt"
                  }
                >
                  {CONTRACT_STATUS_LABELS[status]}
                </strong>
                {contract.isExpired && status === "Active" && (
                  <span className="panel-role-tag panel-role-tag-inactive" style={{ marginLeft: 6 }}>
                    müddəti bitib
                  </span>
                )}
              </dd>
            </div>
            <div className="transaction-document-description">
              <dt>Qeyd</dt>
              <dd>{contract.note || "—"}</dd>
            </div>
          </dl>
          {createdBy && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
              Əməliyyatı icra etdi: <strong>{createdBy}</strong>
            </p>
          )}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h2>Aylıq yük</h2>
          <p className="purchase-total">{money(contract.monthlyAmount)}</p>
          <dl className="purchase-meta" style={{ marginTop: 16 }}>
            <div>
              <dt>Dövr üzrə cəm</dt>
              <dd>{money(contract.totalAmount)}</dd>
            </div>
            <div>
              <dt>Xidmət sayı</dt>
              <dd>{contract.services.length}</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
