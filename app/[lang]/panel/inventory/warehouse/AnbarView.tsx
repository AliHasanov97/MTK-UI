"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  NOMENCLATURE_CATEGORY_LABELS,
  categoryFromOrdinal,
  getAllStock,
  getLowStockItems,
  getStockByNomenclature,
  searchNomenclatures,
  unitFromOrdinal,
  type LowStockDto,
  type NomenclatureListItem,
  type StockDto,
  type StockResponse,
} from "../../../lib/api/inventory";
import { useUnitLabel } from "../../shared/useUnitLabel";
import { usePanelFormat } from "../../shared/format";
import { useErrorMessages } from "../../shared/errors";
import { EntityLink, entityHref } from "../../EntityLinks";
import { Pagination } from "../../shared/ui/Pagination";
import { Segments } from "../../shared/ui/Segments";
import { StatusBadge, type StatusKind } from "../../shared/ui/StatusBadge";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";

type Segment = "stock" | "low";

export function AnbarView() {
  const t = useTranslations("panel.inventory");
  const auth = useAuth();
  const [segment, setSegment] = useState<Segment>("stock");

  if (auth.status !== "authenticated") return null;

  return (
    <div>
      <Segments
        label={t("warehouse.segmentsLabel")}
        value={segment}
        onChange={setSegment}
        options={[
          { value: "stock", label: t("warehouse.stockTab") },
          { value: "low", label: t("warehouse.lowTab") },
        ]}
      />

      {segment === "stock" ? <StockSegment /> : <LowStockSegment />}
    </div>
  );
}

const PAGE_SIZE = 10;
// Every stock row is loaded once to look up quantities for the current page and
// to fill the summary tiles; the stock endpoint has no search or total count.
const STOCK_FETCH_SIZE = 1000;

type StockStatus = "ok" | "low" | "out" | "none";

const STOCK_STATUS: Record<StockStatus, { badge: StatusKind }> = {
  ok: { badge: "active" },
  low: { badge: "partial" },
  out: { badge: "suspended" },
  none: { badge: "cancelled" },
};

function stockStatus(stock: StockDto | undefined, detail: StockResponse | undefined): StockStatus {
  if (!stock) return "none";
  if (stock.quantityOnHand <= 0) return "out";
  if (detail?.isLowStock) return "low";
  return "ok";
}

function StockSegment() {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const tu = useTranslations("panel.ui");
  const unitLabel = useUnitLabel();
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [items, setItems] = useState<NomenclatureListItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [stocks, setStocks] = useState<Map<string, StockDto> | null>(null);
  const [lowCount, setLowCount] = useState(0);
  const [details, setDetails] = useState<Record<string, StockResponse>>({});
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  // A new search term restarts pagination from the first page.
  const filterSignature = JSON.stringify(searchTerm);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    Promise.all([
      getAllStock(auth.accessToken, 1, STOCK_FETCH_SIZE),
      getLowStockItems(auth.accessToken).catch(() => []),
    ])
      .then(([stockRows, lowRows]) => {
        setStocks(new Map(stockRows.map((row) => [row.nomenclatureId, row])));
        setLowCount(lowRows.length);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth]);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchNomenclatures(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      sortCriteria: { columnName: "Code", direction: 0 },
      // Warehouse nomenklatura axtarışı səhifəni 1-dən sayır.
      page: pageNumber,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setItems(res.nomenclatures);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, pageNumber]);

  // Min. stock and the low-stock flag only come from the per-material endpoint,
  // which fails for materials that were never received — so only ask for those
  // that have a stock row.
  useEffect(() => {
    if (auth.status !== "authenticated" || !items || !stocks) return;
    const ids = items.map((item) => item.id).filter((id) => stocks.has(id));
    let active = true;
    Promise.all(ids.map((id) => getStockByNomenclature(auth.accessToken, id).catch(() => null))).then(
      (rows) => {
        if (!active) return;
        setDetails((prev) => {
          const next = { ...prev };
          for (const row of rows) if (row) next[row.nomenclatureId] = row;
          return next;
        });
      },
    );
    return () => {
      active = false;
    };
  }, [auth, items, stocks]);

  if (auth.status !== "authenticated") return null;

  if (error && !items) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const stockRows = stocks ? [...stocks.values()] : [];
  const inStockCount = stockRows.filter((row) => row.quantityOnHand > 0).length;
  const outCount = stockRows.filter((row) => row.quantityOnHand <= 0).length;

  return (
    <>
      <div className="ledger-stats">
        <article className="ledger-stat ledger-stat-in">
          <span className="ledger-stat-label">{t("warehouse.inStock")}</span>
          <strong className="ledger-value-in">{stocks ? inStockCount : "…"}</strong>
          <span className="ledger-stat-caption">{t("warehouse.inStockCaption")}</span>
        </article>
        <article className="ledger-stat ledger-stat-net">
          <span className="ledger-stat-label">{t("warehouse.low")}</span>
          <strong className={lowCount > 0 ? "vendor-value-warn" : "ledger-value-in"}>{stocks ? lowCount : "…"}</strong>
          <span className="ledger-stat-caption">{t("warehouse.lowCaption")}</span>
        </article>
        <article className="ledger-stat ledger-stat-out">
          <span className="ledger-stat-label">{t("warehouse.out")}</span>
          <strong className={outCount > 0 ? "ledger-value-out" : "ledger-value-in"}>{stocks ? outCount : "…"}</strong>
          <span className="ledger-stat-caption">{t("warehouse.outCaption")}</span>
        </article>
      </div>

      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("warehouse.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      <div className="data-table-wrap">
        <div className="vendor-head">
          <h3>{t("warehouse.stockTitle")}</h3>
          <span className="vendor-count">{t("warehouse.materialCount", { count: totalCount })}</span>
        </div>

        {!items || !stocks ? (
          <div className="ledger-skeletons" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="ledger-skeleton" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="ledger-empty">
            <span aria-hidden="true">⌗</span>
            <strong>{t("warehouse.notFoundTitle")}</strong>
            <p>{searchTerm ? t("warehouse.notFoundSearch") : t("warehouse.notFoundEmpty")}</p>
          </div>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tc("code")}</th>
                  <th>{t("fields.material")}</th>
                  <th>{t("fields.category")}</th>
                  <th className="vendor-th-amount">{t("fields.stock")}</th>
                  <th className="vendor-th-amount">{t("fields.minStock")}</th>
                  <th>{tc("status")}</th>
                  <th>{t("fields.lastTransaction")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const stock = stocks.get(item.id);
                  const detail = details[item.id];
                  const statusKey = stockStatus(stock, detail);
                  const status = STOCK_STATUS[statusKey];
                  const unit = unitLabel(unitFromOrdinal(item.unit));
                  return (
                    <tr key={item.id}>
                      <td><EntityLink href={entityHref.nomenclature(item.id)}>{item.code}</EntityLink></td>
                      <td className="vendor-cell-vendor">
                        <Link className="owner-link" href={`/panel/inventory/materials/${item.id}`}>
                          {item.name}
                        </Link>
                        {item.description && <span className="vendor-cell-sub">{item.description}</span>}
                      </td>
                      <td>{t.has(`categories.${categoryFromOrdinal(item.category)}`) ? t(`categories.${categoryFromOrdinal(item.category)}`) : NOMENCLATURE_CATEGORY_LABELS[categoryFromOrdinal(item.category)]}</td>
                      <td className="vendor-amount">
                        <strong>{fmt.quantity(stock?.quantityOnHand ?? 0)}</strong> {unit}
                      </td>
                      <td className="vendor-amount">
                        {detail?.minStockLevel != null ? `${fmt.quantity(detail.minStockLevel)} ${unit}` : tc("emptyValue")}
                      </td>
                      <td>
                        <StatusBadge status={status.badge}>{t(`warehouse.stockStatus.${statusKey}`)}</StatusBadge>
                      </td>
                      <td>{stock?.lastTransactionDate ? fmt.dateTime(stock.lastTransactionDate) : tc("emptyValue")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pageNumber}
          pageCount={pageCount}
          onChange={setPageNumber}
          label={tu("pageOf", { page: pageNumber, pages: pageCount })}
        />
      </div>
    </>
  );
}

function LowStockSegment() {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [items, setItems] = useState<LowStockDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    getLowStockItems(auth.accessToken)
      .then((res) => {
        setItems(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth]);

  if (auth.status !== "authenticated") return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="data-table-wrap">
      <div className="vendor-head">
        <h3>{t("warehouse.lowTitle")}</h3>
        <span className="vendor-count">{t("warehouse.materialCount", { count: items?.length ?? 0 })}</span>
      </div>

      {!items ? (
        <div className="ledger-skeletons" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="ledger-skeleton" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="ledger-empty">
          <span aria-hidden="true">✓</span>
          <strong>{t("warehouse.allSufficientTitle")}</strong>
          <p>{t("warehouse.allSufficientText")}</p>
        </div>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("fields.material")}</th>
                <th className="vendor-th-amount">{t("fields.stock")}</th>
                <th className="vendor-th-amount">{t("fields.minStock")}</th>
                <th className="vendor-th-amount">{t("fields.deficit")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.nomenclatureId}>
                  <td className="vendor-cell-vendor">
                    <Link className="owner-link" href={`/panel/inventory/materials/${s.nomenclatureId}`}>{s.nomenclatureName}</Link>
                    <span className="vendor-cell-sub">{s.nomenclatureCode}</span>
                  </td>
                  <td className="vendor-amount">
                    <strong className="vendor-value-danger">{fmt.quantity(s.quantityOnHand)}</strong>
                  </td>
                  <td className="vendor-amount">{fmt.quantity(s.minStockLevel)}</td>
                  <td className="vendor-amount">
                    <strong className="vendor-value-danger">{fmt.quantity(s.deficit)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
