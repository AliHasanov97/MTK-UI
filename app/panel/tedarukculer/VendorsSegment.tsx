"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../lib/auth/roles";
import {
  VENDOR_TYPE_LABELS,
  deleteVendor,
  getVendor,
  searchVendors,
  setVendorStatus,
  vendorTypeFromOrdinal,
  type VendorListResult,
  type VendorResponse,
} from "../../lib/api/vendors";
import { useConfirm } from "../../components/ConfirmDialog";
import { errorMessage } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { useDebouncedValue } from "../shared/hooks/useDebouncedValue";
import { VendorFormModal } from "./VendorFormModal";
import { TableActions } from "../shared/ui/TableActions";
import { StatusBadge } from "../shared/ui/StatusBadge";

const VENDOR_PAGE_SIZE = 10;

/** Tədarükçü reyestri: axtarış, səhifələmə və sətir əməliyyatları. */
export function VendorsSegment() {
  const auth = useAuth();
  const confirm = useConfirm();
  const canManage = useCanDoEverything();
  const [vendors, setVendors] = useState<VendorListResult[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VendorResponse | null>(null);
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

    searchVendors(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      page: pageNumber - 1,
      pageSize: VENDOR_PAGE_SIZE,
    })
      .then((res) => {
        setVendors(res.vendors);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, pageNumber, reloadKey]);

  if (auth.status !== "authenticated") return null;

  const accessToken = auth.accessToken;
  const pageCount = Math.max(1, Math.ceil(totalCount / VENDOR_PAGE_SIZE));

  async function handleToggleStatus(vendor: VendorListResult) {
    setWorkingId(vendor.id);
    setError(null);
    try {
      await setVendorStatus(accessToken, vendor.id, !vendor.isActive);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  async function handleEdit(vendor: VendorListResult) {
    setWorkingId(vendor.id);
    setError(null);
    try {
      // The list DTO is intentionally light (no note), so the form loads the
      // full record before opening.
      setEditing(await getVendor(accessToken, vendor.id));
      setFormOpen(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(vendor: VendorListResult) {
    if (!(await confirm(`${vendor.name} silinsin? Bu əməliyyat geri qaytarıla bilməz.`))) return;

    setWorkingId(vendor.id);
    setError(null);
    try {
      await deleteVendor(accessToken, vendor.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  if (error && !vendors) {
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
            + Yeni tədarükçü
          </button>
        )}
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!vendors ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : (
        <div className="data-table-wrap">
          <div className="vendor-head">
            <h3>Tədarükçü reyestri</h3>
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
                  <th>Tədarükçü</th>
                  <th>Əlaqə</th>
                  <th>VÖEN</th>
                  <th>Status</th>
                  <th className="ledger-th-amount"></th>
                </tr>
              </thead>
              <tbody>
                {vendors.length === 0 && (
                  <tr>
                    <td colSpan={5}>Nəticə tapılmadı.</td>
                  </tr>
                )}
                {vendors.map((v) => (
                  <tr key={v.id}>
                    <td className="vendor-cell-vendor">
                      <Link className="owner-link" href={`/panel/tedarukculer/${v.id}`}>
                        {v.name}
                      </Link>
                      <span className="vendor-cell-sub">
                        {VENDOR_TYPE_LABELS[vendorTypeFromOrdinal(v.vendorType)]}
                        {v.director ? ` · ${v.director}` : ""}
                      </span>
                    </td>
                    <td>
                      {v.phone ?? "—"}
                      {v.email && <span className="vendor-cell-sub">{v.email}</span>}
                    </td>
                    <td>{v.voen ?? "—"}</td>
                    <td>
                      <StatusBadge status={v.isActive ? "active" : "suspended"}>
                        {v.isActive ? "Aktiv" : "Dayandırılıb"}
                      </StatusBadge>
                    </td>
                    <td>
                      {canManage && (
                        <TableActions>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === v.id}
                            onClick={() => handleEdit(v)}
                          >
                            Redaktə
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === v.id}
                            onClick={() => handleToggleStatus(v)}
                          >
                            {v.isActive ? "Dayandır" : "Aktivləşdir"}
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={workingId === v.id}
                            onClick={() => handleDelete(v)}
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
        <VendorFormModal
          vendor={editing}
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
