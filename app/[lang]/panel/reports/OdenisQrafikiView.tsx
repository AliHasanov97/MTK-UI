"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";
import { Link } from "@/i18n/navigation";
import { useCanPay } from "../../lib/auth/roles";
import { SortDirection, searchApartments, type Apartment } from "../../lib/api/buildings";
import { searchGarages, type GarageListItem } from "../../lib/api/garages";
import {
  exportAnnualPaymentReport,
  getAnnualPaymentReport,
  type AnnualPaymentReportResponse,
  type PropertyAnnualReportRow,
} from "../../lib/api/payments";
import { BalanceTag } from "../shared/finance";
import { ColumnFilter } from "../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../MobileFilterBar";
import { EntityLink, entityHref } from "../EntityLinks";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { saveBlobAsFile } from "../../lib/api/client";
import { useAccessToken } from "../shared/hooks/useAccessToken";

// One big pull for the property lists — same pattern as Borclar/Tranzaksiyalar: the
// server-side filter can only express one comparison and the grid needs every
// apartment/garage anyway (the backend's annual-report endpoint supplies the
// per-month charge data, already aggregated per property).
const FETCH_SIZE = 1000;

// Rendered through a portal straight into <body> — a CSS pseudo-element tooltip
// anchored inside the table gets clipped by the table's own horizontal-scroll
// container (overflow-x:auto clips any content that pops outside its box, in
// every direction, regardless of position:absolute). Fixed positioning computed
// from the hovered cell's own getBoundingClientRect sidesteps that entirely.
const TOOLTIP_WIDTH = 230;
const VIEWPORT_MARGIN = 10;

type TooltipState = { rect: DOMRect; lines: string[] };

function HesabatTooltip({ rect, lines }: TooltipState) {
  const centerX = rect.left + rect.width / 2;
  const half = TOOLTIP_WIDTH / 2;
  const clampedX = Math.min(
    Math.max(centerX, half + VIEWPORT_MARGIN),
    window.innerWidth - half - VIEWPORT_MARGIN,
  );
  // Flip below the cell when there isn't enough room above (e.g. the top table rows).
  const below = rect.top < 90;

  return (
    <div
      className="hesabat-tooltip"
      style={{
        left: clampedX,
        top: below ? rect.bottom + 10 : rect.top - 10,
        transform: below ? "translate(-50%, 0)" : "translate(-50%, -100%)",
      }}
    >
      {lines.map((line, i) => (
        <div key={i} className={i === 0 ? "hesabat-tooltip-title" : undefined}>
          {line}
        </div>
      ))}
      <span
        className="hesabat-tooltip-arrow"
        data-direction={below ? "up" : "down"}
        style={{
          left: centerX - clampedX + half,
          ...(below ? { top: -5 } : { bottom: -5 }),
        }}
      />
    </div>
  );
}

type RowKind = "apartment" | "garage";

type Row = {
  key: string;
  propertyId: string;
  kind: RowKind;
  label: string;
  buildingId?: string;
  buildingName?: string;
  href: string;
};

const CURRENT_YEAR = new Date().getFullYear();

export function OdenisQrafikiView() {
  const t = useTranslations("panel.reports");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const canExport = useCanPay();
  const [apartments, setApartments] = useState<Apartment[] | null>(null);
  const [garages, setGarages] = useState<GarageListItem[] | null>(null);
  const [report, setReport] = useState<AnnualPaymentReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<RowKind>("apartment");
  const [buildingFilter, setBuildingFilter] = useState<string[]>([]);
  const [propertyFilter, setPropertyFilter] = useState<string[]>([]);
  const [debtFilter, setDebtFilter] = useState<string[]>([]);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [exporting, setExporting] = useState(false);

  // Ay adları və filtr variantları cari dildən gəlir.
  const debtOptions = [
    { value: "debt", label: t("chart.debtWith") },
    { value: "clear", label: t("chart.debtClear") },
  ];
  const monthShort = Array.from({ length: 12 }, (_, index) => t(`months.short.${index + 1}`));

  const load = useCallback(() => {
    if (!authToken) return;
    const token = authToken;
    Promise.all([
      searchApartments(token, {
        pageSize: FETCH_SIZE,
        sortCriteria: { columnName: "ApartmentNumber", direction: SortDirection.Ascending },
      }),
      searchGarages(token, { pageSize: FETCH_SIZE }),
      getAnnualPaymentReport(token, year),
    ])
      .then(([apartmentsRes, garagesRes, reportRes]) => {
        setApartments(apartmentsRes.items);
        setGarages(garagesRes.items);
        setReport(reportRes);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, year]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleExport() {
    if (!authToken) return;
    setExporting(true);
    setError(null);
    try {
      const propertyType = typeFilter === "apartment" ? "Apartment" : "Garage";
      const { blob, fileName } = await exportAnnualPaymentReport(authToken, year, propertyType);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  const rows: Row[] = useMemo(() => {
    const aptRows: Row[] = (apartments ?? []).map((a) => ({
      key: `apartment:${a.id}`,
      propertyId: a.id,
      kind: "apartment",
      label: t("chart.apartmentRow", { number: a.apartmentNumber }),
      buildingId: a.building.id,
      buildingName: a.building.name,
      href: `/panel/buildings/apartment/${a.id}`,
    }));
    const garageRows: Row[] = (garages ?? []).map((g) => ({
      key: `garage:${g.id}`,
      propertyId: g.id,
      kind: "garage",
      label: t("chart.garageRow", { number: g.garageNumber }),
      href: `/panel/buildings/garage/${g.id}`,
    }));
    return [...aptRows, ...garageRows];
  }, [apartments, garages, t]);

  const buildingOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of apartments ?? []) map.set(a.building.id, a.building.name);
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [apartments]);

  const reportByProperty = useMemo(() => {
    const map = new Map<string, PropertyAnnualReportRow>();
    for (const row of report?.properties ?? []) {
      map.set(row.propertyId, row);
    }
    return map;
  }, [report]);

  if (!authToken) return null;

  // Qarajların binası olmur: "Bina" sütunu və filtri yalnız Mənzillər tabında göstərilir
  const isApartments = typeFilter === "apartment";

  const term = search.trim().toLowerCase();
  const visibleRows = rows.filter((r) => {
    if (r.kind !== typeFilter) return false;
    if (isApartments && buildingFilter.length > 0 && !(r.buildingId && buildingFilter.includes(r.buildingId))) return false;
    if (propertyFilter.length > 0 && !propertyFilter.includes(r.key)) return false;
    if (term) {
      const haystack = `${r.label} ${r.buildingName ?? ""}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    const propertyReport = reportByProperty.get(r.propertyId);
    if (debtFilter.length > 0) {
      const hasDebt = (propertyReport?.currentDebt ?? 0) > 0.005;
      if (!debtFilter.includes(hasDebt ? "debt" : "clear")) return false;
    }
    return true;
  });

  const propertyOptions = rows.filter((r) => r.kind === typeFilter).map((r) => ({ value: r.key, label: r.label }));
  const buildingFilterOptions = buildingOptions.map(([id, name]) => ({ value: id, label: name }));
  const activeFilterCount = [isApartments ? buildingFilter : [], propertyFilter, debtFilter].filter(
    (f) => f.length > 0,
  ).length;
  function clearFilters() {
    setBuildingFilter([]);
    setPropertyFilter([]);
    setDebtFilter([]);
  }

  const loading = !apartments || !garages || !report;
  const yearOptions = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR - 4 + i);

  return (
    <>
      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      <div className="data-table-wrap hesabat-table-wrap">
        <div className="vendor-head">
          <h3>{t("chart.tableTitle")}</h3>
          <span className="vendor-count">{t("chart.propertyCount", { count: visibleRows.length })}</span>
          {canExport && (
            <button
              type="button"
              className="panel-btn panel-btn-sm"
              disabled={exporting || loading}
              onClick={handleExport}
            >
              {exporting ? t("chart.exporting") : t("chart.exportExcel")}
            </button>
          )}
        </div>

        <div className="ledger-filter-footer" style={{ padding: "12px 18px 0" }}>
          <div className="ledger-segmented" role="group" aria-label={t("chart.propertyTypeAria")}>
            {(["apartment", "garage"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={typeFilter === value}
                className={typeFilter === value ? "active" : ""}
                onClick={() => {
                  if (value === typeFilter) return;
                  setTypeFilter(value);
                  // Əmlak siyahısı tabdan asılıdır, köhnə seçim yeni tabda keçərsizdir
                  setPropertyFilter([]);
                }}
              >
                {value === "apartment" ? t("chart.apartmentsTab") : t("chart.garagesTab")}
              </button>
            ))}
          </div>
          <select className="panel-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <input
            className="panel-search"
            style={{ maxWidth: 300 }}
            placeholder={t("chart.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {activeFilterCount > 0 && (
          <div className="tf-bar" style={{ padding: "10px 18px 0" }}>
            <button type="button" className="tf-chip tf-chip-clear" onClick={clearFilters}>
              {t("chart.clearFilters", { count: activeFilterCount })}
            </button>
          </div>
        )}

        <div style={{ padding: "10px 18px 0" }}>
          <MobileFilterBar>
            {isApartments && (
              <FilterChip label={t("chart.filterBuilding")}>
                <ColumnFilter options={buildingFilterOptions} selected={buildingFilter} onChange={setBuildingFilter} />
              </FilterChip>
            )}
            <FilterChip label={t("chart.filterProperty")}>
              <ColumnFilter options={propertyOptions} selected={propertyFilter} onChange={setPropertyFilter} />
            </FilterChip>
            <FilterChip label={t("chart.filterDebt")}>
              <ColumnFilter options={debtOptions} selected={debtFilter} onChange={setDebtFilter} />
            </FilterChip>
          </MobileFilterBar>
        </div>

        {loading ? (
          <div className="ledger-skeletons" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="ledger-skeleton" />
            ))}
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="ledger-empty">
            <span aria-hidden="true">⌂</span>
            <strong>{t("chart.emptyTitle")}</strong>
            <p>{t("chart.emptyText")}</p>
          </div>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table hesabat-grid">
              <colgroup>
                {isApartments && <col style={{ width: 150 }} />}
                <col style={{ width: 170 }} />
                {monthShort.map((m, index) => (
                  <col key={index} style={{ width: 40 }} />
                ))}
                <col style={{ width: 130 }} />
              </colgroup>
              <thead>
                <tr>
                  {isApartments && (
                    <th>
                      <div className="th-row">
                        <span className="th-label">{t("chart.filterBuilding")}</span>
                        <ColumnFilter options={buildingFilterOptions} selected={buildingFilter} onChange={setBuildingFilter} />
                      </div>
                    </th>
                  )}
                  <th className="hesabat-row-head">
                    <div className="th-row">
                      <span className="th-label">{t("chart.filterProperty")}</span>
                      <ColumnFilter options={propertyOptions} selected={propertyFilter} onChange={setPropertyFilter} />
                    </div>
                  </th>
                  {monthShort.map((m, index) => (
                    <th key={index}>{m}</th>
                  ))}
                  <th>
                    <div className="th-row">
                      <span className="th-label">{t("chart.filterDebt")}</span>
                      <ColumnFilter options={debtOptions} selected={debtFilter} onChange={setDebtFilter} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r) => {
                  const propertyReport = reportByProperty.get(r.propertyId);
                  const months = propertyReport?.months;
                  return (
                    <tr key={r.key}>
                      {isApartments && <td><EntityLink href={r.buildingId ? entityHref.building(r.buildingId) : null}>{r.buildingName}</EntityLink></td>}
                      <td className="hesabat-row-head">
                        <Link className="owner-link" href={r.href}>
                          {r.label}
                        </Link>
                      </td>
                      {monthShort.map((label, i) => {
                        const cell = months?.[i];
                        const monthName = t(`months.long.${i + 1}`);
                        if (!cell || cell.status === null) {
                          const lines = [`${monthName} ${year}`, t("chart.tooltipNoCharge")];
                          return (
                            <td
                              key={label}
                              className="hesabat-cell hesabat-cell-empty"
                              onMouseEnter={(e) => setTooltip({ rect: e.currentTarget.getBoundingClientRect(), lines })}
                              onMouseLeave={() => setTooltip(null)}
                            >
                              ·
                            </td>
                          );
                        }
                        // ChargeStatus ordinal: 0 Unpaid, 1 PartiallyPaid, 2 Paid.
                        const cls =
                          cell.status === 2
                            ? "hesabat-cell-paid"
                            : cell.status === 1
                              ? "hesabat-cell-partial"
                              : "hesabat-cell-unpaid";
                        const symbol = cell.status === 2 ? "+" : cell.status === 1 ? "±" : "−";
                        const statusKey = `chart.chargeStatus.${cell.status}`;
                        const statusLabel = t.has(statusKey) ? t(statusKey) : String(cell.status);
                        const remaining = cell.amount - cell.paidAmount;
                        const lines = [
                          `${monthName} ${year}`,
                          t("chart.tooltipStatus", { status: statusLabel }),
                          t("chart.tooltipMonthlyFee", { amount: fmt.money(cell.amount) }),
                          t("chart.tooltipPaid", { amount: fmt.money(cell.paidAmount) }),
                          ...(remaining > 0.005 ? [t("chart.tooltipRemaining", { amount: fmt.money(remaining) })] : []),
                        ];
                        return (
                          <td
                            key={label}
                            className={`hesabat-cell ${cls}`}
                            onMouseEnter={(e) => setTooltip({ rect: e.currentTarget.getBoundingClientRect(), lines })}
                            onMouseLeave={() => setTooltip(null)}
                          >
                            {symbol}
                          </td>
                        );
                      })}
                      <td>
                        <BalanceTag balance={-(propertyReport?.currentDebt ?? 0)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {tooltip && createPortal(<HesabatTooltip rect={tooltip.rect} lines={tooltip.lines} />, document.body)}
    </>
  );
}
