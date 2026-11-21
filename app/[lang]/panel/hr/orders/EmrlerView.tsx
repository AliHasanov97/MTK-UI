"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { QueryComparisonType } from "../../../lib/api/buildings";
import {
  ORDER_KINDS,
  orderKindFromValue,
  searchOrders,
  type OrderItem,
  type OrderKind,
} from "../../../lib/api/hr";
import { ColumnFilter } from "../../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../../MobileFilterBar";
import { DocumentDetailModal, type DocTarget } from "../DocumentDetailModal";
import { CreateOrderModal } from "../CreateDocumentModals";
import { Pagination } from "../Pagination";
import { PAGE_SIZE } from "../shared";
import { EntityLink, entityHref } from "../../EntityLinks";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";

const ORDER_KEYS = Object.keys(ORDER_KINDS) as OrderKind[];

export function EmrlerView() {
  const authToken = useAccessToken();
  const t = useTranslations("panel.hr.orders");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [items, setItems] = useState<OrderItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<number[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState<DocTarget | null>(null);

  const typeOptions = ORDER_KEYS.map((k) => ({ value: ORDER_KINDS[k].value as number, label: t(`types.${k}`) }));

  const [prevFilterType, setPrevFilterType] = useState(filterType);
  if (filterType !== prevFilterType) {
    setPrevFilterType(filterType);
    setPageNumber(1);
  }

  useEffect(() => {
    if (!authToken) return;
    searchOrders(authToken, {
      filters:
        filterType.length > 0
          ? [{ columnName: "Type", comparison: QueryComparisonType.In, value: filterType }]
          : null,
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
  }, [authToken, filterType, pageNumber, reloadKey, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;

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
        {filterType.length > 0 && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={() => setFilterType([])}>
            {t("clearFiltersCount", { count: 1 })}
          </button>
        )}
        <button
          type="button"
          className="panel-btn panel-btn-primary"
          style={{ marginLeft: "auto" }}
          onClick={() => setShowCreate(true)}
        >
          + {t("newOrder")}
        </button>
      </div>

      <MobileFilterBar activeCount={filterType.length > 0 ? 1 : 0} onClear={() => setFilterType([])}>
        <FilterChip label={tc("type")}>
          <ColumnFilter options={typeOptions} selected={filterType} onChange={setFilterType} />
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
                  <th>{t("orderNo")}</th>
                  <th>
                    <div className="th-row">
                      <span className="th-label">{tc("type")}</span>
                      <ColumnFilter options={typeOptions} selected={filterType} onChange={setFilterType} />
                    </div>
                  </th>
                  <th>{t("employeeOrApplicant")}</th>
                  <th>{t("createdBy")}</th>
                  <th>{tc("date")}</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={5}>{tc("noResults")}.</td>
                  </tr>
                )}
                {items.map((o) => {
                  const kind = orderKindFromValue(o.type);
                  return (
                    <tr
                      key={o.id}
                      className="doc-row"
                      onClick={() => kind && setDetail({ type: "order", kind, id: o.id })}
                    >
                      <td>{o.orderNumber}</td>
                      <td>{kind ? t(`types.${kind}`) : o.type}</td>
                      <td>{o.employee ? <EntityLink href={entityHref.employee(o.employee.id)}>{o.employee.name}</EntityLink> : (o.jobApplicant?.name ?? t("allEmployees"))}</td>
                      <td>{o.createdBy?.name ?? tc("emptyValue")}</td>
                      <td>{fmt.dateTime(o.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={pageNumber} pageCount={pageCount} totalCount={totalCount} onChange={setPageNumber} />
        </div>
      )}

      {detail && (
        <DocumentDetailModal
          accessToken={accessToken}
          target={detail}
          onClose={() => setDetail(null)}
          onChanged={() => setReloadKey((k) => k + 1)}
        />
      )}

      {showCreate && (
        <CreateOrderModal
          accessToken={accessToken}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
