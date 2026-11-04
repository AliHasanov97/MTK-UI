"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../lib/auth/roles";
import {
  CUSTOMER_TYPE_LABELS,
  customerTypeFromOrdinal,
  deleteCustomer,
  getCustomer,
  searchCustomers,
  setCustomerStatus,
  type CustomerListResult,
  type CustomerResponse,
} from "../../lib/api/customers";
import { useConfirm } from "../../components/ConfirmDialog";
import { errorMessage } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { useDebouncedValue } from "../shared/hooks/useDebouncedValue";
import { CustomerFormModal } from "./CustomerFormModal";
import { TableActions } from "../shared/ui/TableActions";
import { StatusBadge } from "../shared/ui/StatusBadge";

const PAGE_SIZE = 10;

/** Müştəri reyestri: axtarış, səhifələmə və sətir əməliyyatları. */
export function CustomersSegment() {
  const auth = useAuth();
  const confirm = useConfirm();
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
  }, [auth, searchTerm, pageNumber, reloadKey]);

  if (auth.status !== "authenticated") return null;

  const accessToken = auth.accessToken;
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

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
    if (!(await confirm(`${customer.name} silinsin? Bu əməliyyat geri qaytarıla bilməz.`))) return;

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
        <h2>Məlumat alınmadı</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder="Axtar (ad, VÖEN, rəhbər, e-poçt…)"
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
            + Yeni müştəri
          </button>
        )}
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!customers ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : (
        <div className="data-table-wrap">
          <div className="vendor-head">
            <h3>Müştəri reyestri</h3>
            <span className="vendor-count">{totalCount} qeyd</span>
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
                  <th>Müştəri</th>
                  <th>Əlaqə</th>
                  <th>VÖEN</th>
                  <th>Status</th>
                  <th className="ledger-th-amount"></th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={5}>Nəticə tapılmadı.</td>
                  </tr>
                )}
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="vendor-cell-vendor">
                      <Link className="owner-link" href={`/panel/musteriler/${c.id}`}>
                        {c.name}
                      </Link>
                      <span className="vendor-cell-sub">
                        {CUSTOMER_TYPE_LABELS[customerTypeFromOrdinal(c.customerType)]}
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
                        {c.isActive ? "Aktiv" : "Dayandırılıb"}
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
                            Redaktə
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === c.id}
                            onClick={() => handleToggleStatus(c)}
                          >
                            {c.isActive ? "Dayandır" : "Aktivləşdir"}
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={workingId === c.id}
                            onClick={() => handleDelete(c)}
                          >
                            Sil
                          </button>
                        </TableActions>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={pageNumber} pageCount={pageCount} onChange={setPageNumber} label={<>Səhifə {pageNumber}/{pageCount}</>} />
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
