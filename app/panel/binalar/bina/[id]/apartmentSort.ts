// FullName isn't a mapped column on Owner, so "Sahib" is filterable but not
// sortable (EF can't translate the ORDER BY) — same as the Mənzillər page.
export type SortColumn = "apartmentNumber" | "floor" | "roomCount" | "areaSquareMeters" | "status";
export type SortState = { column: SortColumn; direction: "asc" | "desc" };

export const SORT_COLUMN_MAP: Record<SortColumn, string> = {
  apartmentNumber: "ApartmentNumber",
  floor: "Floor",
  roomCount: "RoomCount",
  areaSquareMeters: "AreaSquareMeters",
  status: "Status",
};

export const NO_OWNER = "__NONE__";
export type DebtFilter = "debtor" | "clear";
