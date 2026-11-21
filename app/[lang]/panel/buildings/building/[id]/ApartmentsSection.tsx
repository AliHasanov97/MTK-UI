"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  QueryComparisonType,
  SortDirection,
  searchApartments,
  type Apartment,
  type QueryFilter,
} from "../../../../lib/api/buildings";
import { useErrorMessages } from "../../../shared/errors";
import { Pagination } from "../../../shared/ui/Pagination";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";
import { ApartmentFilterBar } from "./ApartmentFilterBar";
import { ApartmentsTable } from "./ApartmentsTable";
import { NO_OWNER, SORT_COLUMN_MAP, type DebtFilter, type SortColumn, type SortState } from "./apartmentSort";

const PAGE_SIZE = 10;

export function ApartmentsSection({
  accessToken,
  buildingId,
  allApartments,
  debtByApartment,
  reloadKey,
}: {
  accessToken: string;
  buildingId: string;
  /** Every apartment of the building — only used to build the filter option lists. */
  allApartments: Apartment[];
  debtByApartment: Map<string, number> | null;
  reloadKey: number;
}) {
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const [apartments, setApartments] = useState<Apartment[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [numberFilter, setNumberFilter] = useState<string[]>([]);
  const [floorFilter, setFloorFilter] = useState<number[]>([]);
  const [roomFilter, setRoomFilter] = useState<number[]>([]);
  const [areaFilter, setAreaFilter] = useState<number[]>([]);
  const [ownerFilter, setOwnerFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [debtFilter, setDebtFilter] = useState<DebtFilter[]>([]);
  // Floor order reads naturally for a single building; ApartmentNumber is a
  // string column, so sorting by it puts "11" after "106".
  const [sort, setSort] = useState<SortState>({ column: "floor", direction: "asc" });
  const [pageNumber, setPageNumber] = useState(1);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const debtorIds = debtByApartment
    ? [...debtByApartment.entries()].filter(([, debt]) => debt > 0.005).map(([id]) => id)
    : [];
  const debtorKey = debtorIds.join(",");

  // Any filter/search/sort change restarts pagination from the first page.
  const filterSignature = JSON.stringify([
    searchTerm,
    numberFilter,
    floorFilter,
    roomFilter,
    areaFilter,
    ownerFilter,
    statusFilter,
    debtFilter,
    sort,
  ]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    const filters: QueryFilter[] = [
      { columnName: "BuildingId", comparison: QueryComparisonType.Equals, value: buildingId },
    ];
    if (numberFilter.length > 0) {
      filters.push({ columnName: "ApartmentNumber", comparison: QueryComparisonType.In, value: numberFilter });
    }
    if (floorFilter.length > 0) {
      filters.push({ columnName: "Floor", comparison: QueryComparisonType.In, value: floorFilter });
    }
    if (roomFilter.length > 0) {
      filters.push({ columnName: "RoomCount", comparison: QueryComparisonType.In, value: roomFilter });
    }
    if (areaFilter.length > 0) {
      filters.push({ columnName: "AreaSquareMeters", comparison: QueryComparisonType.In, value: areaFilter });
    }
    if (statusFilter.length > 0) {
      filters.push({ columnName: "Status", comparison: QueryComparisonType.In, value: statusFilter });
    }
    // "Sahibsiz" together with specific owners would need an OR the backend's
    // filter engine doesn't support, so that mixed selection sends no owner filter.
    const realOwners = ownerFilter.filter((v) => v !== NO_OWNER);
    const noOwnerSelected = ownerFilter.includes(NO_OWNER);
    if (realOwners.length > 0 && !noOwnerSelected) {
      filters.push({ columnName: "CurrentOwnerId", comparison: QueryComparisonType.In, value: realOwners });
    } else if (noOwnerSelected && realOwners.length === 0) {
      filters.push({ columnName: "CurrentOwnerId", comparison: QueryComparisonType.IsNull });
    }
    // Debt lives in Payments, so it is filtered by the ids of the apartments that owe.
    // Both options selected means "everything" — no filter.
    const debtors = debtorKey === "" ? [] : debtorKey.split(",");
    if (debtFilter.length === 1 && debtFilter[0] === "debtor") {
      filters.push(
        debtors.length > 0
          ? { columnName: "Id", comparison: QueryComparisonType.In, value: debtors }
          : { columnName: "Id", comparison: QueryComparisonType.IsNull },
      );
    } else if (debtFilter.length === 1 && debtFilter[0] === "clear" && debtors.length > 0) {
      filters.push({ columnName: "Id", comparison: QueryComparisonType.NotIn, value: debtors });
    }

    searchApartments(accessToken, {
      filters,
      sortCriteria: {
        columnName: SORT_COLUMN_MAP[sort.column],
        direction: sort.direction === "asc" ? SortDirection.Ascending : SortDirection.Descending,
      },
      searchTerm: searchTerm || undefined,
      // Buildings modulunda səhifə 0-dan sayılır (Skip(page * pageSize)).
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setApartments(res.items);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [
    accessToken,
    buildingId,
    searchTerm,
    numberFilter,
    floorFilter,
    roomFilter,
    areaFilter,
    ownerFilter,
    statusFilter,
    debtFilter,
    debtorKey,
    sort,
    pageNumber,
    reloadKey,
  ]);

  function handleSort(column: SortColumn) {
    setSort((prev) =>
      prev.column === column
        ? { column, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { column, direction: "asc" },
    );
  }

  const numeric = (x: string, y: string) => x.localeCompare(y, undefined, { numeric: true });
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);
  const numberOptions = [...new Set(allApartments.map((a) => a.apartmentNumber))]
    .sort(numeric)
    .map((n) => ({ value: n, label: n }));
  const floorOptions = [...new Set(allApartments.map((a) => a.floor))]
    .sort((x, y) => x - y)
    .map((floor) => ({ value: floor, label: t("floorLabel", { floor }) }));
  const roomOptions = [...new Set(allApartments.map((a) => a.roomCount))]
    .sort((x, y) => x - y)
    .map((rooms) => ({ value: rooms, label: t("roomsLabel", { count: rooms }) }));
  const areaOptions = [...new Set(allApartments.map((a) => a.areaSquareMeters))]
    .sort((x, y) => x - y)
    .map((area) => ({ value: area, label: t("areaValue", { area }) }));
  const statusOptions = [...new Set(allApartments.map((a) => a.status))]
    .sort()
    .map((status) => ({ value: status, label: statusLabel(status) }));
  const ownerOptions = [
    ...[...new Map(allApartments.filter((a) => a.currentOwner).map((a) => [a.currentOwner!.id, a.currentOwner!.name])).entries()]
      .sort((a, b) => numeric(a[1], b[1]))
      .map(([id, name]) => ({ value: id, label: name })),
    { value: NO_OWNER, label: t("noOwner") },
  ];
  const debtOptions: { value: DebtFilter; label: string }[] = [
    { value: "debtor", label: t("apartmentsSection.debtor") },
    { value: "clear", label: t("apartmentsSection.clear") },
  ];

  const activeFilterCount = [
    numberFilter,
    floorFilter,
    roomFilter,
    areaFilter,
    ownerFilter,
    statusFilter,
    debtFilter,
  ].filter((f) => f.length > 0).length;

  function clearFilters() {
    setNumberFilter([]);
    setFloorFilter([]);
    setRoomFilter([]);
    setAreaFilter([]);
    setOwnerFilter([]);
    setStatusFilter([]);
    setDebtFilter([]);
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">⌂</span>
        {t("apartments")}
        <span className="vendor-count" style={{ marginLeft: "auto" }}>
          {t("apartmentsSection.count", { count: totalCount })}
        </span>
      </h4>

      <ApartmentFilterBar
        searchInput={searchInput}
        onSearchInput={setSearchInput}
        activeFilterCount={activeFilterCount}
        onClear={clearFilters}
        options={{ number: numberOptions, floor: floorOptions, room: roomOptions, area: areaOptions, owner: ownerOptions, status: statusOptions, debt: debtOptions }}
        filters={{ number: numberFilter, floor: floorFilter, room: roomFilter, area: areaFilter, owner: ownerFilter, status: statusFilter, debt: debtFilter }}
        setters={{
          number: setNumberFilter,
          floor: setFloorFilter,
          room: setRoomFilter,
          area: setAreaFilter,
          owner: setOwnerFilter,
          status: setStatusFilter,
          debt: setDebtFilter,
        }}
      />

      {error && <p className="form-error">{error}</p>}

      {!apartments ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <>
          <ApartmentsTable
            apartments={apartments}
            debtByApartment={debtByApartment}
            sort={sort}
            onSort={handleSort}
            searchTerm={searchTerm}
            activeFilterCount={activeFilterCount}
            options={{ number: numberOptions, floor: floorOptions, room: roomOptions, area: areaOptions, owner: ownerOptions, status: statusOptions, debt: debtOptions }}
            filters={{ number: numberFilter, floor: floorFilter, room: roomFilter, area: areaFilter, owner: ownerFilter, status: statusFilter, debt: debtFilter }}
            setters={{
              number: setNumberFilter,
              floor: setFloorFilter,
              room: setRoomFilter,
              area: setAreaFilter,
              owner: setOwnerFilter,
              status: setStatusFilter,
              debt: setDebtFilter,
            }}
          />
          <Pagination page={pageNumber} pageCount={pageCount} onChange={setPageNumber} />
        </>
      )}
    </section>
  );
}
