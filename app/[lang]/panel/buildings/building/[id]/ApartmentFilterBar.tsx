"use client";

import { useTranslations } from "next-intl";
import { ColumnFilter } from "../../../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../../../MobileFilterBar";
import type { DebtFilter } from "./apartmentSort";

export type ApartmentFilterOptions = {
  number: { value: string; label: string }[];
  floor: { value: number; label: string }[];
  room: { value: number; label: string }[];
  area: { value: number; label: string }[];
  owner: { value: string; label: string }[];
  status: { value: string; label: string }[];
  debt: { value: DebtFilter; label: string }[];
};

export type ApartmentFilters = {
  number: string[];
  floor: number[];
  room: number[];
  area: number[];
  owner: string[];
  status: string[];
  debt: DebtFilter[];
};

export function ApartmentFilterBar({
  searchInput,
  onSearchInput,
  activeFilterCount,
  onClear,
  options,
  filters,
  setters,
}: {
  searchInput: string;
  onSearchInput: (value: string) => void;
  activeFilterCount: number;
  onClear: () => void;
  options: ApartmentFilterOptions;
  filters: ApartmentFilters;
  setters: {
    number: (v: string[]) => void;
    floor: (v: number[]) => void;
    room: (v: number[]) => void;
    area: (v: number[]) => void;
    owner: (v: string[]) => void;
    status: (v: string[]) => void;
    debt: (v: DebtFilter[]) => void;
  };
}) {
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  return (
    <>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("apartmentsSection.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => onSearchInput(e.target.value)}
        />
        {activeFilterCount > 0 && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={onClear}>
            {t("clearFiltersCount", { count: activeFilterCount })}
          </button>
        )}
      </div>

      <MobileFilterBar activeCount={activeFilterCount} onClear={onClear}>
        <FilterChip label={t("number")}>
          <ColumnFilter options={options.number} selected={filters.number} onChange={setters.number} />
        </FilterChip>
        <FilterChip label={t("floor")}>
          <ColumnFilter options={options.floor} selected={filters.floor} onChange={setters.floor} />
        </FilterChip>
        <FilterChip label={t("room")}>
          <ColumnFilter options={options.room} selected={filters.room} onChange={setters.room} />
        </FilterChip>
        <FilterChip label={t("area")}>
          <ColumnFilter options={options.area} selected={filters.area} onChange={setters.area} />
        </FilterChip>
        <FilterChip label={t("owner")}>
          <ColumnFilter options={options.owner} selected={filters.owner} onChange={setters.owner} />
        </FilterChip>
        <FilterChip label={tc("status")}>
          <ColumnFilter options={options.status} selected={filters.status} onChange={setters.status} />
        </FilterChip>
        <FilterChip label={t("debt")}>
          <ColumnFilter options={options.debt} selected={filters.debt} onChange={setters.debt} />
        </FilterChip>
      </MobileFilterBar>
    </>
  );
}
