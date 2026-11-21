"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../lib/auth/roles";
import {
  customerTypeFromOrdinal,
  deleteCustomer,
  getCustomer,
  searchCustomers,
  setCustomerStatus,
  type CustomerListResult,
  type CustomerResponse,
} from "../../lib/api/customers";
import { useConfirm } from "../../components/ConfirmDialog";
import { useErrorMessages } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { useDebouncedValue } from "../shared/hooks/useDebouncedValue";
import { CustomerFormModal } from "./CustomerFormModal";
import { TableActions } from "../shared/ui/TableActions";
import { StatusBadge } from "../shared/ui/StatusBadge";

const PAGE_SIZE = 10;

/** Müştəri reyestri: axtarış, səhifələmə və sətir əməliyyatları. */
export function CustomersSegment() {
  const auth = useAuth();
  const t = useTranslations("panel.customers");
  const tc = useTranslations("panel.common");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages();
  const canManage = useCanDoEverything();
  const [customers, setCustomers] = useState<CustomerListResult[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerResponse | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);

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

    searchCustomers(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setCustomers(res.customers);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, pageNumber, reloadKey, errorMessage]);

  if (auth.status !== "authenticated") return null;

  const accessToken = auth.accessToken;
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const typeLabel = (value: string) => (t.has(`type.${value}`) ? t(`type.${value}`) : value);

  async function handleToggleStatus(customer: CustomerListResult) {
    setWorkingId(customer.id);
    setError(null);
    try {
      await setCustomerStatus(accessToken, customer.id, !customer.isActive);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  async function handleEdit(customer: CustomerListResult) {
    setWorkingId(customer.id);
    setError(null);
    try {
      // The list DTO is intentionally light (no note), so the form loads the
      // full record before opening.
      setEditing(await getCustomer(accessToken, customer.id));
      setFormOpen(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(customer: CustomerListResult) {
    if (!(await confirm({ message: t("list.confirmDelete", { name: customer.name }), tone: "danger" })))
      return;

    setWorkingId(customer.id);
    setError(null);
    try {
      await deleteCustomer(accessToken, customer.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  if (error && !customers) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("list.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        {canManage && (
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            {t("list.newCustomer")}
          </button>
        )}
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!customers ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <div className="vendor-head">
            <h3>{t("list.registry")}</h3>
            <span className="vendor-count">{t("list.count", { count: totalCount })}</span>
          </div>
          <div className="owner-table-scroll">
            <table className="data-table vendor-table">
              <colgroup>
                <col className="vendor-col-vendor" />
                <col className="vendor-col-desc" />
                <col className="vendor-col-source" />
                <col className="vendor-col-status" />
                <col className="vendor-col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th>{t("list.columns.customer")}</th>
                  <th>{t("list.columns.contact")}</th>
                  <th>{t("list.columns.voen")}</th>
                  <th>{t("list.columns.status")}</th>
                  <th className="ledger-th-amount"></th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={5}>{t("list.noResults")}</td>
                  </tr>
                )}
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="vendor-cell-vendor">
                      <Link className="owner-link" href={`/panel/customers/${c.id}`}>
                        {c.name}
                      </Link>
                      <span className="vendor-cell-sub">
                        {typeLabel(customerTypeFromOrdinal(c.customerType))}
                        {c.director ? ` · ${c.director}` : ""}
                      </span>
                    </td>
                    <td>
                      {c.phone ?? "—"}
                      {c.email && <span className="vendor-cell-sub">{c.email}</span>}
                    </td>
                    <td>{c.voen ?? "—"}</td>
                    <td>
                      <StatusBadge status={c.isActive ? "active" : "suspended"}>
                        {c.isActive ? t("list.active") : t("list.suspended")}
                      </StatusBadge>
                    </td>
                    <td>
                      {canManage && (
                        <TableActions>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === c.id}
                            onClick={() => handleEdit(c)}
                          >
                            {t("list.edit")}
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === c.id}
                            onClick={() => handleToggleStatus(c)}
                          >
                            {c.isActive ? t("list.suspend") : t("list.activate")}
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={workingId === c.id}
                            onClick={() => handleDelete(c)}
                          >
                            {t("list.delete")}
                          </button>
                        </TableActions>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pageNumber} pageCount={pageCount} onChange={setPageNumber} />
        </div>
      )}

      {formOpen && (
        <CustomerFormModal
          customer={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={() => {
            setFormOpen(false);
            setEditing(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
