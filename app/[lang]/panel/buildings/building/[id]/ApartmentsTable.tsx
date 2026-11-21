"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Apartment } from "../../../../lib/api/buildings";
import { ColumnFilter, SortIcon } from "../../../ColumnFilter";
import { usePanelFormat } from "../../../shared/format";
import type { SortColumn, SortState } from "./apartmentSort";
import type { ApartmentFilterOptions, ApartmentFilters } from "./ApartmentFilterBar";

export function ApartmentsTable({
  apartments,
  debtByApartment,
  sort,
  onSort,
  searchTerm,
  activeFilterCount,
  options,
  filters,
  setters,
}: {
  apartments: Apartment[];
  debtByApartment: Map<string, number> | null;
  sort: SortState;
  onSort: (column: SortColumn) => void;
  searchTerm: string;
  activeFilterCount: number;
  options: ApartmentFilterOptions;
  filters: ApartmentFilters;
  setters: {
    number: (v: string[]) => void;
    floor: (v: number[]) => void;
    room: (v: number[]) => void;
    area: (v: number[]) => void;
    owner: (v: string[]) => void;
    status: (v: string[]) => void;
    debt: (v: ApartmentFilters["debt"]) => void;
  };
}) {
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);
  const sortableHeader = (column: SortColumn, label: string) => (
    <span className="th-label" onClick={() => onSort(column)}>
      {label} <SortIcon active={sort.column === column} direction={sort.direction} />
    </span>
  );

  return (
    <div className="owner-table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>
              <div className="th-row">
                {sortableHeader("apartmentNumber", t("apartment"))}
                <ColumnFilter options={options.number} selected={filters.number} onChange={setters.number} />
              </div>
            </th>
            <th>
              <div className="th-row">
                {sortableHeader("floor", t("floor"))}
                <ColumnFilter options={options.floor} selected={filters.floor} onChange={setters.floor} />
              </div>
            </th>
            <th>
              <div className="th-row">
                {sortableHeader("roomCount", t("room"))}
                <ColumnFilter options={options.room} selected={filters.room} onChange={setters.room} />
              </div>
            </th>
            <th>
              <div className="th-row">
                {sortableHeader("areaSquareMeters", t("areaSqm"))}
                <ColumnFilter options={options.area} selected={filters.area} onChange={setters.area} />
              </div>
            </th>
            <th>
              <div className="th-row">
                <span>{t("owner")}</span>
                <ColumnFilter options={options.owner} selected={filters.owner} onChange={setters.owner} />
              </div>
            </th>
            <th>
              <div className="th-row">
                {sortableHeader("status", tc("status"))}
                <ColumnFilter options={options.status} selected={filters.status} onChange={setters.status} />
              </div>
            </th>
            <th className="vendor-th-amount">
              <div className="th-row">
                <span>{t("openDebt")}</span>
                {debtByApartment && (
                  <ColumnFilter options={options.debt} selected={filters.debt} onChange={setters.debt} />
                )}
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {apartments.length === 0 && (
            <tr>
              <td colSpan={7}>
                {searchTerm || activeFilterCount > 0 ? tc("noResults") : t("apartmentsSection.emptyBuilding")}
              </td>
            </tr>
          )}
          {apartments.map((a) => {
            const debt = debtByApartment?.get(a.id) ?? 0;
            return (
              <tr key={a.id}>
                <td>
                  <Link className="owner-link" href={`/panel/buildings/apartment/${a.id}`}>
                    {a.apartmentNumber}
                  </Link>
                </td>
                <td>{a.floor}</td>
                <td>{a.roomCount}</td>
                <td>{a.areaSquareMeters}</td>
                <td>
                  {a.currentOwner ? (
                    <Link className="owner-link" href={`/panel/buildings/owners/${a.currentOwner.id}`}>
                      {a.currentOwner.name}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <span className="panel-role-tag">{statusLabel(a.status)}</span>
                </td>
                <td className="vendor-amount">
                  {debtByApartment === null ? (
                    "…"
                  ) : debt > 0.005 ? (
                    <strong className="vendor-value-danger">{fmt.money(debt)}</strong>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
