"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { QueryComparisonType, SortDirection, type QueryFilter } from "../../../lib/api/buildings";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  createEmployee,
  deleteEmployee,
  searchEmployees,
  type EmployeeForm,
  type EmployeeListItem,
} from "../../../lib/api/hr";
import { ColumnFilter, SortIcon } from "../../ColumnFilter";
import { Modal } from "../../Modal";
import { Pagination } from "../Pagination";
import { PAGE_SIZE, fullName } from "../shared";
import { usePanelFormat } from "../../shared/format";
import { emptyEmployeeForm } from "./EmployeeForm";
import { EmployeeFormFields } from "./EmployeeSections";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { FormActions } from "../../shared/ui/FormActions";
import { useErrorMessages } from "../../shared/errors";

// Filtr siyahılarını doldurmaq üçün bir dəfə süzgəcsiz yüklənən işçi sayı (cədvəl öz səhifələnmiş sorğusunu işlədir)
const FILTER_SOURCE_SIZE = 1000;

type SortColumn = "RegisterNumber" | "Surname" | "FinCode" | "StartWorkDate";

export function IscilerView() {
  const t = useTranslations("panel.hr.employees.list");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const th = useTranslations("panel.hr.common");
  const locale = useLocale();
  const authToken = useAccessToken();
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const fmt = usePanelFormat();
  const [items, setItems] = useState<EmployeeListItem[] | null>(null);
  const [source, setSource] = useState<EmployeeListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState<string[]>([]);
  const [finFilter, setFinFilter] = useState<string[]>([]);
  const [jobFilter, setJobFilter] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<number[]>([]);
  const [sort, setSort] = useState<{ column: SortColumn; direction: "asc" | "desc" }>({
    column: "RegisterNumber",
    direction: "asc",
  });
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const initials = (e: { surname: string; name: string }) =>
    `${e.surname?.[0] ?? ""}${e.name?.[0] ?? ""}`.toLocaleUpperCase(locale);

  /** Enum dəyərinin görünən etiketi: tərcümə varsa tərcümə, yoxsa backend mətni. */
  const enumText = (group: string, value: number | null | undefined) => {
    if (value === null || value === undefined) return "—";
    return te.has(`${group}.${value}`) ? te(`${group}.${value}`) : String(value);
  };

  /** İşə başlama tarixindən bu günə qədər olan müddət, məs. "2 il 3 ay" */
  const tenure = (startIso: string): string => {
    const start = new Date(startIso);
    if (Number.isNaN(start.getTime())) return "";
    const now = new Date();
    let months = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
    if (now.getDate() < start.getDate()) months -= 1;
    if (months < 1) return t("tenureLessThanMonth");
    const y = Math.floor(months / 12);
    const m = months % 12;
    return [y ? t("tenureYears", { count: y }) : "", m ? t("tenureMonths", { count: m }) : ""]
      .filter(Boolean)
      .join(" ");
  };

  const employmentTypeOptions = EMPLOYMENT_TYPES.map((o) => ({ value: o.value, label: enumText("employmentTypes", o.value) }));
  const employeeStatusOptions = EMPLOYEE_STATUSES.map((o) => ({ value: o.value, label: enumText("employeeStatuses", o.value) }));

  // Hər hansı süzgəc / axtarış / çeşidləmə dəyişəndə cari səhifə etibarsız olur
  const filterSignature = JSON.stringify([searchTerm, employeeFilter, finFilter, jobFilter, typeFilter, statusFilter, sort]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  // Filtr siyahıları üçün bütün işçilər (süzgəcsiz)
  useEffect(() => {
    if (!authToken) return;
    searchEmployees(authToken, { page: 0, pageSize: FILTER_SOURCE_SIZE })
      .then((res) => setSource(res.data))
      .catch(() => {
        /* filtr siyahıları əlavə imkandır; əsas cədvəl öz xətasını göstərir */
      });
  }, [authToken, reloadKey]);

  useEffect(() => {
    if (!authToken) return;
    const filters: QueryFilter[] = [];
    if (employeeFilter.length) filters.push({ columnName: "Id", comparison: QueryComparisonType.In, value: employeeFilter });
    if (finFilter.length) filters.push({ columnName: "FinCode", comparison: QueryComparisonType.In, value: finFilter });
    if (jobFilter.length) filters.push({ columnName: "JobId", comparison: QueryComparisonType.In, value: jobFilter });
    if (typeFilter.length) filters.push({ columnName: "EmploymentType", comparison: QueryComparisonType.In, value: typeFilter });
    if (statusFilter.length) filters.push({ columnName: "IsActive", comparison: QueryComparisonType.In, value: statusFilter });

    searchEmployees(authToken, {
      filters: filters.length ? filters : null,
      searchTerm: searchTerm || undefined,
      sortCriteria: {
        columnName: sort.column,
        direction: sort.direction === "asc" ? SortDirection.Ascending : SortDirection.Descending,
      },
      // Backend-in `page` parametri sıfırdan başlayan səhifə nömrəsidir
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
  }, [authToken, searchTerm, employeeFilter, finFilter, jobFilter, typeFilter, statusFilter, sort, pageNumber, reloadKey, errorMessage]);

  const employeeOptions = useMemo(
    () =>
      [...source]
        .sort((a, b) => fullName(a).localeCompare(fullName(b), locale))
        .map((e) => ({ value: e.id, label: fullName(e) })),
    [source, locale],
  );
  const finOptions = useMemo(
    () =>
      [...new Set(source.map((e) => e.finCode).filter((v): v is string => Boolean(v)))]
        .sort()
        .map((v) => ({ value: v, label: v })),
    [source],
  );
  const jobOptions = useMemo(() => {
    const byId = new Map<string, string>();
    for (const e of source) if (e.job) byId.set(e.job.id, e.job.name);
    return [...byId.entries()].sort((a, b) => a[1].localeCompare(b[1], locale)).map(([value, label]) => ({ value, label }));
  }, [source, locale]);

  if (!authToken) return null;
  const accessToken = authToken;

  function handleSort(column: SortColumn) {
    setSort((prev) =>
      prev.column === column ? { column, direction: prev.direction === "asc" ? "desc" : "asc" } : { column, direction: "asc" },
    );
  }

  async function handleDelete(employee: EmployeeListItem) {
    if (
      !(await confirm({
        message: t("deleteConfirm", { name: fullName(employee) }),
        tone: "danger",
        title: th("confirmDeleteTitle"),
        confirmLabel: tc("delete"),
        cancelLabel: tc("cancel"),
      }))
    )
      return;
    setWorkingId(employee.id);
    setError(null);
    try {
      await deleteEmployee(accessToken, employee.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  const activeFilterCount = [employeeFilter, finFilter, jobFilter, typeFilter, statusFilter].filter((f) => f.length > 0).length;

  function clearFilters() {
    setEmployeeFilter([]);
    setFinFilter([]);
    setJobFilter([]);
    setTypeFilter([]);
    setStatusFilter([]);
    setSearchInput("");
  }

  if (error && !items) {
    return (
      <div className="panel-denied">
        <h2>{t("loadFailedTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  const sortIcon = (column: SortColumn) => <SortIcon active={sort.column === column} direction={sort.direction} />;

  return (
    <div>
      <div className="em-toolbar">
        <input
          type="search"
          className="em-search"
          placeholder={t("searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        {(activeFilterCount > 0 || searchTerm) && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={clearFilters}>
            {activeFilterCount > 0 ? t("clearFiltersCount", { count: activeFilterCount }) : t("clearFilters")}
          </button>
        )}
        <button type="button" className="panel-btn panel-btn-primary em-add" onClick={() => setShowCreate(true)}>
          {t("add")}
        </button>
      </div>

      <div className="em-mobile-filters" aria-label={t("filtersAria")}>
        <span className="em-mf">
          {t("columns.employee")} <ColumnFilter options={employeeOptions} selected={employeeFilter} onChange={setEmployeeFilter} />
        </span>
        <span className="em-mf">
          {t("columns.job")} <ColumnFilter options={jobOptions} selected={jobFilter} onChange={setJobFilter} />
        </span>
        <span className="em-mf">
          {t("columns.fin")} <ColumnFilter options={finOptions} selected={finFilter} onChange={setFinFilter} />
        </span>
        <span className="em-mf">
          {t("columns.employmentType")}
          <ColumnFilter options={employmentTypeOptions} selected={typeFilter} onChange={setTypeFilter} />
        </span>
        <span className="em-mf">
          {t("columns.status")}
          <ColumnFilter options={employeeStatusOptions} selected={statusFilter} onChange={setStatusFilter} />
        </span>
        <select
          className="panel-select em-mf-sort"
          aria-label={t("sortAria")}
          value={`${sort.column}:${sort.direction}`}
          onChange={(e) => {
            const [column, direction] = e.target.value.split(":");
            setSort({ column: column as SortColumn, direction: direction as "asc" | "desc" });
          }}
        >
          <option value="RegisterNumber:asc">{t("sort.registerAsc")}</option>
          <option value="RegisterNumber:desc">{t("sort.registerDesc")}</option>
          <option value="Surname:asc">{t("sort.surnameAsc")}</option>
          <option value="Surname:desc">{t("sort.surnameDesc")}</option>
          <option value="StartWorkDate:desc">{t("sort.newest")}</option>
          <option value="StartWorkDate:asc">{t("sort.oldest")}</option>
        </select>
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!items ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="em-table-wrap">
          <div className="em-table-scroll">
            <table className="em-table">
              <thead>
                <tr>
                  <th className="em-col-no">
                    <div className="th-row">
                      <span className="th-label" onClick={() => handleSort("RegisterNumber")}>
                        {t("columns.no")} {sortIcon("RegisterNumber")}
                      </span>
                    </div>
                  </th>
                  <th>
                    <div className="th-row">
                      <span className="th-label" onClick={() => handleSort("Surname")}>
                        {t("columns.employee")} {sortIcon("Surname")}
                      </span>
                      <ColumnFilter options={employeeOptions} selected={employeeFilter} onChange={setEmployeeFilter} />
                    </div>
                  </th>
                  <th>
                    <div className="th-row">
                      <span className="th-label">{t("columns.job")}</span>
                      <ColumnFilter options={jobOptions} selected={jobFilter} onChange={setJobFilter} />
                    </div>
                  </th>
                  <th>
                    <div className="th-row">
                      <span className="th-label" onClick={() => handleSort("FinCode")}>
                        {t("columns.fin")} {sortIcon("FinCode")}
                      </span>
                      <ColumnFilter options={finOptions} selected={finFilter} onChange={setFinFilter} />
                    </div>
                  </th>
                  <th>{t("columns.phone")}</th>
                  <th>
                    <div className="th-row">
                      <span className="th-label">{t("columns.employmentType")}</span>
                      <ColumnFilter options={employmentTypeOptions} selected={typeFilter} onChange={setTypeFilter} />
                    </div>
                  </th>
                  <th>
                    <div className="th-row">
                      <span className="th-label" onClick={() => handleSort("StartWorkDate")}>
                        {t("columns.startWork")} {sortIcon("StartWorkDate")}
                      </span>
                    </div>
                  </th>
                  <th>
                    <div className="th-row">
                      <span className="th-label">{t("columns.status")}</span>
                      <ColumnFilter options={employeeStatusOptions} selected={statusFilter} onChange={setStatusFilter} />
                    </div>
                  </th>
                  <th aria-label={tc("actions")} />
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={9} className="em-empty">
                      <strong>{activeFilterCount > 0 || searchTerm ? t("emptyNotFoundTitle") : t("emptyTitle")}</strong>
                      <span>{activeFilterCount > 0 || searchTerm ? t("emptyFilterHint") : t("emptyHint")}</span>
                    </td>
                  </tr>
                )}
                {items.map((e) => {
                  const active = e.isActive === 1;
                  return (
                    <tr key={e.id} className={active ? "" : "em-row-off"}>
                      <td className="em-col-no" data-label={t("columns.no")}>{e.registerNumber}</td>
                      <td className="em-cell-person" data-label={t("columns.employee")}>
                        <div className="em-person">
                          <span className={`em-avatar ${e.gender === 2 ? "em-avatar-f" : ""}`}>{initials(e)}</span>
                          <Link className="em-name" href={`/panel/hr/employees/${e.id}`}>
                            {fullName(e)}
                          </Link>
                        </div>
                      </td>
                      <td data-label={t("columns.job")}>{e.job?.name ?? "—"}</td>
                      <td data-label={t("columns.fin")}>{e.finCode ?? "—"}</td>
                      <td data-label={t("columns.phone")}>{e.phoneNumber ?? "—"}</td>
                      <td data-label={t("columns.employmentType")}>{enumText("employmentTypes", e.employmentType)}</td>
                      <td data-label={t("columns.startWork")}>
                        {fmt.date(e.startWorkDate)}
                        <small className="em-sub">{tenure(e.startWorkDate)}</small>
                      </td>
                      <td data-label={t("columns.status")}>
                        <span className={`panel-role-tag ${active ? "panel-role-tag-good" : "panel-role-tag-bad"}`}>
                          {enumText("employeeStatuses", e.isActive)}
                        </span>
                      </td>
                      <td className="em-cell-actions">
                        <div className="em-actions">
                          <Link className="panel-btn panel-btn-sm" href={`/panel/hr/employees/${e.id}`}>
                            {t("open")}
                          </Link>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={workingId === e.id}
                            onClick={() => handleDelete(e)}
                          >
                            {tc("delete")}
                          </button>
                        </div>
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
        <CreateEmployeeModal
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

function CreateEmployeeModal({
  accessToken,
  onClose,
  onCreated,
}: {
  accessToken: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations("panel.hr.employees.list");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [form, setForm] = useState<EmployeeForm>(emptyEmployeeForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.jobId) {
      setError(t("jobRequired"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createEmployee(accessToken, form);
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("createTitle")} wide onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <EmployeeFormFields form={form} setForm={setForm} />
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} submitLabel={tc("create")} />
      </form>
    </Modal>
  );
}
