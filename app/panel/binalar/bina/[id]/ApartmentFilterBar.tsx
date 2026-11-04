"use client";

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
  return (
    <>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder="Axtar (mənzil nömrəsi, sahib…)"
          value={searchInput}
          onChange={(e) => onSearchInput(e.target.value)}
        />
        {activeFilterCount > 0 && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={onClear}>
            Filtrləri təmizlə ({activeFilterCount})
          </button>
        )}
      </div>

      <MobileFilterBar activeCount={activeFilterCount} onClear={onClear}>
        <FilterChip label="Nömrə">
          <ColumnFilter options={options.number} selected={filters.number} onChange={setters.number} />
        </FilterChip>
        <FilterChip label="Mərtəbə">
          <ColumnFilter options={options.floor} selected={filters.floor} onChange={setters.floor} />
        </FilterChip>
        <FilterChip label="Otaq">
          <ColumnFilter options={options.room} selected={filters.room} onChange={setters.room} />
        </FilterChip>
        <FilterChip label="Sahə">
          <ColumnFilter options={options.area} selected={filters.area} onChange={setters.area} />
        </FilterChip>
        <FilterChip label="Sahib">
          <ColumnFilter options={options.owner} selected={filters.owner} onChange={setters.owner} />
        </FilterChip>
        <FilterChip label="Status">
          <ColumnFilter options={options.status} selected={filters.status} onChange={setters.status} />
        </FilterChip>
        <FilterChip label="Borc">
          <ColumnFilter options={options.debt} selected={filters.debt} onChange={setters.debt} />
        </FilterChip>
      </MobileFilterBar>
    </>
  );
}
