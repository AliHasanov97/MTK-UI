"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { QueryComparisonType } from "../../../../lib/api/buildings";
import {
  ORDER_FOR_APPLICATION,
  applicationKindFromValue,
  orderKindFromValue,
  searchApplications,
  searchOrders,
  type ApplicationItem,
  type OrderItem,
} from "../../../../lib/api/hr";
import { CreateApplicationModal, CreateOrderModal } from "../../CreateDocumentModals";
import { DocumentDetailModal, type DocTarget } from "../../DocumentDetailModal";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";

/** İşçiyə aid ərizə və əmrlər; sətrə klikləyəndə detal pəncərəsi (PDF, imzalı sənəd və s.) açılır. */
export function EmployeeDocumentsTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.documents");
  const tKind = useTranslations("panel.hr.forms");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [applications, setApplications] = useState<ApplicationItem[] | null>(null);
  const [orders, setOrders] = useState<OrderItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [detail, setDetail] = useState<DocTarget | null>(null);
  const [creating, setCreating] = useState<"application" | "order" | null>(null);

  useEffect(() => {
    // Backend ümumi Filters ilə işləyir: "EmployeeId" şərti bütün ərizə/əmr növlərindən işçinin sənədlərini seçir
    const params = {
      filters: [{ columnName: "EmployeeId", comparison: QueryComparisonType.Equals, value: employeeId }],
      sortCriteria: { columnName: "CreatedAt", direction: 1 as const },
      page: 0,
      pageSize: 100,
    };
    Promise.all([searchApplications(accessToken, params), searchOrders(accessToken, params)])
      .then(([apps, ords]) => {
        setApplications(apps.data);
        setOrders(ords.data);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, reloadKey, errorMessage]);

  const statusText = (status: string) =>
    te.has(`applicationStatus.${status}`) ? te(`applicationStatus.${status}`) : status;

  return (
    <div className="hr-docs">
      {error && <p className="form-error">{error}</p>}
      {!applications || !orders ? (
        !error && <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <>
          <section className="hr-section">
            <h3 className="hr-section-title">
              {t("applications")}
              <button type="button" className="panel-btn panel-btn-sm panel-btn-primary hr-section-edit" onClick={() => setCreating("application")}>
                {t("addApplication")}
              </button>
            </h3>
            {applications.length === 0 ? (
              <div className="hr-empty">
                <strong>{t("noApplicationsTitle")}</strong>
                <span>{t("noApplicationsText")}</span>
              </div>
            ) : (
              <div className="em-table-scroll">
                <table className="em-table">
                  <thead>
                    <tr>
                      <th className="em-col-no">{t("columns.no")}</th>
                      <th>{t("columns.kind")}</th>
                      <th>{t("columns.date")}</th>
                      <th>{t("columns.status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((a) => {
                      const kind = applicationKindFromValue(a.type);
                      const pending = a.status === "PendingApproval";
                      const linkedOrder = a.order;
                      return (
                        <tr
                          key={a.id}
                          className="doc-row"
                          onClick={() => kind && setDetail({ type: "application", kind, id: a.id })}
                        >
                          <td className="em-col-no" data-label={t("columns.no")}>{a.applicationNumber}</td>
                          <td data-label={t("columns.kind")}>{kind ? tKind(`applicationKinds.${kind}`) : a.type}</td>
                          <td data-label={t("columns.date")}>{fmt.dateTime(a.createdAt)}</td>
                          <td data-label={t("columns.status")}>
                            {pending || !kind ? (
  <span className="panel-role-tag panel-role-tag-warn">{t("pending")}</span>
) : a.status === "ConvertedToOrder" ? (
  linkedOrder ? (
    <button
      type="button"
      className="panel-role-tag panel-role-tag-good doc-status-link"
      title={t("openOrder")}
      onClick={(e) => {
        e.stopPropagation();
        setDetail({ type: "order", kind: ORDER_FOR_APPLICATION[kind], id: linkedOrder.id });
      }}
    >
      {t("convertedWithOrder", { number: linkedOrder.name })}
    </button>
  ) : (
    <span className="panel-role-tag panel-role-tag-good">{t("converted")}</span>
  )
) : (
  <span className="panel-role-tag panel-role-tag-warn">{statusText(a.status)}</span>
)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="hr-section">
            <h3 className="hr-section-title">
              {t("orders")}
              <button type="button" className="panel-btn panel-btn-sm panel-btn-primary hr-section-edit" onClick={() => setCreating("order")}>
                {t("addOrder")}
              </button>
            </h3>
            {orders.length === 0 ? (
              <div className="hr-empty">
                <strong>{t("noOrdersTitle")}</strong>
                <span>{t("noOrdersText")}</span>
              </div>
            ) : (
              <div className="em-table-scroll">
                <table className="em-table">
                  <thead>
                    <tr>
                      <th className="em-col-no">{t("columns.no")}</th>
                      <th>{t("columns.kind")}</th>
                      <th>{t("columns.date")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => {
                      const kind = orderKindFromValue(o.type);
                      return (
                        <tr key={o.id} className="doc-row" onClick={() => kind && setDetail({ type: "order", kind, id: o.id })}>
                          <td className="em-col-no" data-label={t("columns.no")}>{o.orderNumber}</td>
                          <td data-label={t("columns.kind")}>{kind ? tKind(`orderKinds.${kind}`) : o.type}</td>
                          <td data-label={t("columns.date")}>{fmt.dateTime(o.createdAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {creating === "application" && (
        <CreateApplicationModal
          accessToken={accessToken}
          employeeId={employeeId}
          onClose={() => setCreating(null)}
          onCreated={() => {
            setCreating(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
      {creating === "order" && (
        <CreateOrderModal
          accessToken={accessToken}
          employeeId={employeeId}
          onClose={() => setCreating(null)}
          onCreated={() => {
            setCreating(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {detail && (
        <DocumentDetailModal
          accessToken={accessToken}
          target={detail}
          onClose={() => setDetail(null)}
          onChanged={() => setReloadKey((k) => k + 1)}
        />
      )}
    </div>
  );
}
