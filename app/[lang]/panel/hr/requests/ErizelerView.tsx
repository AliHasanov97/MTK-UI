"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { QueryComparisonType } from "../../../lib/api/buildings";
import {
  APPLICATION_KINDS,
  ORDER_FOR_APPLICATION,
  applicationKindFromValue,
  searchApplications,
  type ApplicationItem,
  type ApplicationKind,
} from "../../../lib/api/hr";
import { ColumnFilter } from "../../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../../MobileFilterBar";
import { DocumentDetailModal, type DocTarget } from "../DocumentDetailModal";
import { CreateApplicationModal } from "../CreateDocumentModals";
import { Pagination } from "../Pagination";
import { PAGE_SIZE } from "../shared";
import { EntityLink, entityHref } from "../../EntityLinks";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";

const KINDS = Object.keys(APPLICATION_KINDS) as ApplicationKind[];

export function ErizelerView() {
  const authToken = useAccessToken();
  const t = useTranslations("panel.hr.requests");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [items, setItems] = useState<ApplicationItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<number[]>([]);
  const [filterStatus, setFilterStatus] = useState<number[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState<DocTarget | null>(null);

  const typeOptions = KINDS.map((k) => ({ value: APPLICATION_KINDS[k].value as number, label: t(`types.${k}`) }));
  const statusOptions = [
    { value: 0, label: t("status.PendingApproval") },
    { value: 1, label: t("status.ConvertedToOrder") },
  ];

  const filterSignature = JSON.stringify([filterType, filterStatus]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (!authToken) return;
    const filters = [];
    if (filterType.length > 0) {
      filters.push({ columnName: "Type", comparison: QueryComparisonType.In, value: filterType });
    }
    if (filterStatus.length > 0) {
      filters.push({ columnName: "Status", comparison: QueryComparisonType.In, value: filterStatus });
    }
    searchApplications(authToken, {
      filters: filters.length > 0 ? filters : null,
      sortCriteria: { columnName: "CreatedAt", direction: 1 },
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setItems(res.data);
        setTotalCount(res.totalCount);
        setPageCount(res.pageCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, filterType, filterStatus, pageNumber, reloadKey, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;

  const activeFilterCount = [filterType, filterStatus].filter((f) => f.length > 0).length;

  function clearFilters() {
    setFilterType([]);
    setFilterStatus([]);
  }

  if (error && !items) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="panel-toolbar">
        {activeFilterCount > 0 && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={clearFilters}>
            {t("clearFiltersCount", { count: activeFilterCount })}
          </button>
        )}
        <button
          type="button"
          className="panel-btn panel-btn-primary"
          style={{ marginLeft: "auto" }}
          onClick={() => setShowCreate(true)}
        >
          + {t("newRequest")}
        </button>
      </div>

      <MobileFilterBar activeCount={activeFilterCount} onClear={clearFilters}>
        <FilterChip label={tc("type")}>
          <ColumnFilter options={typeOptions} selected={filterType} onChange={setFilterType} />
        </FilterChip>
        <FilterChip label={tc("status")}>
          <ColumnFilter options={statusOptions} selected={filterStatus} onChange={setFilterStatus} />
        </FilterChip>
      </MobileFilterBar>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!items ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("applicationNo")}</th>
                  <th>
                    <div className="th-row">
                      <span className="th-label">{tc("type")}</span>
                      <ColumnFilter options={typeOptions} selected={filterType} onChange={setFilterType} />
                    </div>
                  </th>
                  <th>{t("employeeOrApplicant")}</th>
                  <th>{t("createdBy")}</th>
                  <th>{tc("date")}</th>
                  <th>
                    <div className="th-row">
                      <span className="th-label">{tc("status")}</span>
                      <ColumnFilter options={statusOptions} selected={filterStatus} onChange={setFilterStatus} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6}>{tc("noResults")}.</td>
                  </tr>
                )}
                {items.map((a) => {
                  const kind = applicationKindFromValue(a.type);
                  const pending = a.status === "PendingApproval";
                  const linkedOrder = a.order;
                  return (
                    <tr
                      key={a.id}
                      className="doc-row"
                      onClick={() => kind && setDetail({ type: "application", kind, id: a.id })}
                    >
                      <td>{a.applicationNumber}</td>
                      <td>{kind ? t(`types.${kind}`) : a.type}</td>
                      <td>{a.employee ? <EntityLink href={entityHref.employee(a.employee.id)}>{a.employee.name}</EntityLink> : (a.jobApplicant?.name ?? tc("emptyValue"))}</td>
                      <td>{a.createdBy?.name ?? tc("emptyValue")}</td>
                      <td>{fmt.dateTime(a.createdAt)}</td>
                      <td>
                        {pending || !kind ? (
  <span className="panel-role-tag panel-role-tag-warn">{t("status.PendingApproval")}</span>
) : a.status === "ConvertedToOrder" ? (
  linkedOrder ? (
    <button
      type="button"
      className="panel-role-tag panel-role-tag-good doc-status-link"
      title={t("openRelatedOrder")}
      onClick={(e) => {
        e.stopPropagation();
        setDetail({ type: "order", kind: ORDER_FOR_APPLICATION[kind], id: linkedOrder.id });
      }}
    >
      {t("convertedToOrderWithNumber", { number: linkedOrder.name })} →
    </button>
  ) : (
    <span className="panel-role-tag panel-role-tag-good">{t("convertedToOrder")}</span>
  )
) : (
  <span className="panel-role-tag panel-role-tag-warn">
    {t.has(`status.${a.status}`) ? t(`status.${a.status}`) : a.status}
  </span>
)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={pageNumber} pageCount={pageCount} totalCount={totalCount} onChange={setPageNumber} />
        </div>
      )}

      {showCreate && (
        <CreateApplicationModal
          accessToken={accessToken}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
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
