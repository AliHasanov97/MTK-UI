"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../lib/auth/roles";
import { QueryComparisonType, SortDirection, type QueryFilter } from "../../../lib/api/buildings";
import type { OwnerListItem } from "../../../lib/api/owners";
import {
  GARAGE_TYPE_LABELS,
  createGarage,
  searchGarages,
  type GarageTypeKey,
  type GarageListItem,
} from "../../../lib/api/garages";
import { ColumnFilter, SortIcon } from "../../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../../MobileFilterBar";
import { Modal } from "../../Modal";
import { OwnerPicker } from "../OwnerPicker";
import { useErrorMessages } from "../../shared/errors";
import { Pagination } from "../../shared/ui/Pagination";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { FormActions } from "../../shared/ui/FormActions";

// Owner is left out on purpose: Owner.FullName is a computed C# property
// (FirstName + " " + LastName), not a mapped column, so EF can't translate
// an ORDER BY on it — the same limitation apartments' Sahibi sort has.
type SortColumn = "garageNumber" | "type";

type SortState = { column: SortColumn; direction: "asc" | "desc" } | null;

const SORT_COLUMN_MAP: Record<SortColumn, string> = {
  garageNumber: "GarageNumber",
  type: "Type",
};

const PAGE_SIZE = 10;

export function GaragesView() {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const errorMessage = useErrorMessages();
  const canManage = useCanDoEverything();
  const [garages, setGarages] = useState<GarageListItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [typeFilter, setTypeFilter] = useState<string[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const filterSignature = JSON.stringify([searchTerm, sort, typeFilter]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated") return;

    const sortCriteria = sort
      ? {
          columnName: SORT_COLUMN_MAP[sort.column],
          direction: sort.direction === "asc" ? SortDirection.Ascending : SortDirection.Descending,
        }
      : null;

    const filters: QueryFilter[] = [];
    if (typeFilter.length > 0) {
      filters.push({ columnName: "Type", comparison: QueryComparisonType.In, value: typeFilter });
    }

    searchGarages(auth.accessToken, {
      filters: filters.length > 0 ? filters : null,
      sortCriteria,
      searchTerm: searchTerm || undefined,
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setGarages(res.items);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, sort, typeFilter, pageNumber, reloadKey]);

  if (auth.status !== "authenticated") return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!garages) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  const garageTypeLabel = (value: string) =>
    t.has(`garageType.${value}`) ? t(`garageType.${value}`) : value;
  const TYPE_OPTIONS = (Object.keys(GARAGE_TYPE_LABELS) as GarageTypeKey[]).map((k) => ({
    value: k as string,
    label: garageTypeLabel(k),
  }));

  function handleSort(column: SortColumn) {
    setSort((prev) =>
      prev?.column === column
        ? { column, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { column, direction: "asc" },
    );
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("garagesList.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        {typeFilter.length > 0 && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={() => setTypeFilter([])}>
            {t("clearFiltersCount", { count: typeFilter.length })}
          </button>
        )}
        {canManage && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
            {t("garagesList.newGarage")}
          </button>
        )}
      </div>

      <MobileFilterBar activeCount={typeFilter.length > 0 ? 1 : 0} onClear={() => setTypeFilter([])}>
        <FilterChip label={tc("type")}>
          <ColumnFilter options={TYPE_OPTIONS} selected={typeFilter} onChange={setTypeFilter} />
        </FilterChip>
      </MobileFilterBar>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>
                <span className="th-label" onClick={() => handleSort("garageNumber")}>
                  {t("number")} <SortIcon active={sort?.column === "garageNumber"} direction={sort?.direction ?? "asc"} />
                </span>
              </th>
              <th>
                <div className="th-row">
                  <span className="th-label" onClick={() => handleSort("type")}>
                    {tc("type")} <SortIcon active={sort?.column === "type"} direction={sort?.direction ?? "asc"} />
                  </span>
                  <ColumnFilter options={TYPE_OPTIONS} selected={typeFilter} onChange={setTypeFilter} />
                </div>
              </th>
              <th>{tc("notes")}</th>
              <th>{t("ownerColumn")}</th>
            </tr>
          </thead>
          <tbody>
            {garages.length === 0 && (
              <tr>
                <td colSpan={4}>{tc("noResults")}</td>
              </tr>
            )}
            {garages.map((g) => (
              <tr key={g.id}>
                <td>
                  <Link className="owner-link" href={`/panel/buildings/garage/${g.id}`}>
                    {g.garageNumber}
                  </Link>
                </td>
                <td>{garageTypeLabel(g.type)}</td>
                <td>{g.description ?? tc("emptyValue")}</td>
                <td>
                  {g.owner ? (
                    <Link className="owner-link" href={`/panel/buildings/owners/${g.owner.id}`}>
                      {g.owner.name}
                    </Link>
                  ) : (
                    tc("emptyValue")
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={pageNumber}
          pageCount={pageCount}
          onChange={setPageNumber}
          label={<>{t("garagesList.totalPage", { count: totalCount, page: pageNumber, pages: pageCount })}</>}
        />
      </div>

      {showCreate && (
        <CreateGarageModal
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}

function CreateGarageModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const [owner, setOwner] = useState<OwnerListItem | null>(null);
  const [garageNumber, setGarageNumber] = useState("");
  const [garageType, setGarageType] = useState<GarageTypeKey>("OpenParking");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;
  const garageTypeLabel = (value: string) =>
    t.has(`garageType.${value}`) ? t(`garageType.${value}`) : value;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createGarage(accessToken, {
        ownerId: owner?.id ?? null,
        garageNumber,
        garageType,
        description: description || null,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("garagesList.createTitle")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="garage-number">{t("number")}</label>
            <input
              id="garage-number"
              required
              value={garageNumber}
              onChange={(e) => setGarageNumber(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="garage-type">{tc("type")}</label>
            <select
              id="garage-type"
              value={garageType}
              onChange={(e) => setGarageType(e.target.value as GarageTypeKey)}
            >
              {(Object.keys(GARAGE_TYPE_LABELS) as GarageTypeKey[]).map((key) => (
                <option key={key} value={key}>
                  {garageTypeLabel(key)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="garage-description">{tc("notes")}</label>
          <input id="garage-description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <OwnerPicker selected={owner} onSelect={setOwner} label={t("garagesList.ownerOptional")} />
        <FormActions onCancel={onClose} saving={saving} submitLabel={tc("create")} />
      </form>
    </Modal>
  );
}
