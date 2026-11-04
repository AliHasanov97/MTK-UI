"use client";

import {
  BILLING_PERIOD_LABELS,
  billingPeriodFromOrdinal,
  type ContractResponse,
  type ContractServiceResponse,
} from "../../../lib/api/contracts";
import { TableActions } from "../../shared/ui/TableActions";

const money = (n: number) => `${n.toFixed(2)} ₼`;

/** Müqavilə üzrə xidmətlərin cədvəli və ona aid qeyd. */
export function ContractServices({
  contract,
  isDraft,
  canManage,
  busy,
  creators,
  onAdd,
  onEdit,
  onRemove,
  onToggle,
}: {
  contract: ContractResponse;
  isDraft: boolean;
  canManage: boolean;
  busy: boolean;
  creators: Record<string, string>;
  onAdd: () => void;
  onEdit: (service: ContractServiceResponse) => void;
  onRemove: (service: ContractServiceResponse) => void;
  onToggle: (service: ContractServiceResponse) => void;
}) {
  return (
    <section className="data-table-wrap purchase-lines">
      <div className="transaction-document-heading">
        <h2>Müqavilə üzrə xidmətlər</h2>
        {canManage && isDraft && (
          <button type="button" className="panel-btn panel-btn-sm panel-btn-primary" onClick={onAdd}>
            + Xidmət əlavə et
          </button>
        )}
      </div>

      {contract.services.length === 0 ? (
        <p className="panel-page-lead">
          Hələ xidmət yoxdur. Müqavilə aktivləşməzdən əvvəl ən azı bir xidmət əlavə edilməlidir.
        </p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Xidmət</th>
                <th>Növ</th>
                <th>Qiymət</th>
                <th>Status</th>
                <th>Yaradan</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {contract.services.map((s) => {
                const isOneTime = billingPeriodFromOrdinal(s.billingPeriod) === "OneTime";
                return (
                  <tr key={s.id}>
                    <td>
                      {s.name}
                      {s.description && <span style={{ color: "#8a938c" }}> · {s.description}</span>}
                      {s.paymentTermDays != null && (
                        <span style={{ color: "#8a938c" }}> · ödəniş {s.paymentTermDays} gün</span>
                      )}
                    </td>
                    <td>{BILLING_PERIOD_LABELS[billingPeriodFromOrdinal(s.billingPeriod)]}</td>
                    <td>
                      {isOneTime && s.periodAmount <= 0 ? (
                        <span style={{ color: "#8a938c" }}>Təyin olunmayıb</span>
                      ) : (
                        <strong>{money(s.periodAmount)}</strong>
                      )}
                    </td>
                    <td>
                      <span className={`panel-role-tag${s.isActive ? "" : " panel-role-tag-inactive"}`}>
                        {s.isActive ? "Aktiv" : "Dayandırılıb"}
                      </span>
                    </td>
                    <td>{creators[s.id] ?? "—"}</td>
                    <td>
                      {canManage && (
                        <TableActions>
                          {isDraft && (
                            <>
                              <button
                                type="button"
                                className="panel-btn panel-btn-sm"
                                disabled={busy}
                                onClick={() => onEdit(s)}
                              >
                                Redaktə
                              </button>
                              <button
                                type="button"
                                className="panel-btn panel-btn-sm panel-btn-danger"
                                disabled={busy}
                                onClick={() => onRemove(s)}
                              >
                                Sil
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={busy}
                            onClick={() => onToggle(s)}
                          >
                            {s.isActive ? "Dayandır" : "Bərpa et"}
                          </button>
                        </TableActions>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isDraft && (
        <p className="panel-page-lead" style={{ margin: "12px 0 0" }}>
          Xidmətlərin qiyməti yalnız «Hazırlanır» mərhələsində dəyişdirilir — aktiv müqavilədə təsdiqlənmiş
          qiymətin sonradan dəyişməsi auditə ziddir. Tək xidməti dayandırmaq isə mümkündür.
        </p>
      )}
    </section>
  );
}
