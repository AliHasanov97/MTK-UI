"use client";

import { useTranslations } from "next-intl";
import {
  billingPeriodFromOrdinal,
  type ContractResponse,
  type ContractServiceResponse,
} from "../../../lib/api/contracts";
import { usePanelFormat } from "../../shared/format";
import { TableActions } from "../../shared/ui/TableActions";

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
  const t = useTranslations("panel.contracts");
  const fmt = usePanelFormat();

  return (
    <section className="data-table-wrap purchase-lines">
      <div className="transaction-document-heading">
        <h2>{t("services.title")}</h2>
        {canManage && isDraft && (
          <button type="button" className="panel-btn panel-btn-sm panel-btn-primary" onClick={onAdd}>
            {t("services.add")}
          </button>
        )}
      </div>

      {contract.services.length === 0 ? (
        <p className="panel-page-lead">{t("services.empty")}</p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("services.columns.service")}</th>
                <th>{t("services.columns.type")}</th>
                <th>{t("services.columns.price")}</th>
                <th>{t("services.columns.status")}</th>
                <th>{t("services.columns.creator")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {contract.services.map((s) => {
                const periodKey = billingPeriodFromOrdinal(s.billingPeriod);
                const isOneTime = periodKey === "OneTime";
                return (
                  <tr key={s.id}>
                    <td>
                      {s.name}
                      {s.description && <span style={{ color: "#8a938c" }}> · {s.description}</span>}
                      {s.paymentTermDays != null && (
                        <span style={{ color: "#8a938c" }}> · {t("services.paymentTerm", { days: s.paymentTermDays })}</span>
                      )}
                    </td>
                    <td>{t(`billingPeriod.${periodKey}`)}</td>
                    <td>
                      {isOneTime && s.periodAmount <= 0 ? (
                        <span style={{ color: "#8a938c" }}>{t("services.notSet")}</span>
                      ) : (
                        <strong>{fmt.money(s.periodAmount)}</strong>
                      )}
                    </td>
                    <td>
                      <span className={`panel-role-tag${s.isActive ? "" : " panel-role-tag-inactive"}`}>
                        {s.isActive ? t("services.active") : t("services.suspended")}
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
                                {t("services.edit")}
                              </button>
                              <button
                                type="button"
                                className="panel-btn panel-btn-sm panel-btn-danger"
                                disabled={busy}
                                onClick={() => onRemove(s)}
                              >
                                {t("services.delete")}
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={busy}
                            onClick={() => onToggle(s)}
                          >
                            {s.isActive ? t("services.suspend") : t("services.resume")}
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
          {t("services.priceLockNote")}
        </p>
      )}
    </section>
  );
}
