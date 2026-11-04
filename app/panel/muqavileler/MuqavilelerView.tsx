"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../lib/auth/roles";
import { QueryComparisonType, type QueryFilter } from "../../lib/api/buildings";
import {
  CONTRACT_STATUS_LABELS,
  contractStatusFromOrdinal,
  createContract,
  searchContracts,
  type ContractListItem,
} from "../../lib/api/contracts";
import { searchCustomers, type CustomerListResult } from "../../lib/api/customers";
import { searchVendors, type VendorListResult } from "../../lib/api/vendors";
import { Modal } from "../Modal";
import { SearchableSelect } from "../SearchableSelect";
import { DateInput } from "../../components/DateInput";
import { EntityLink, partyHref } from "../EntityLinks";
import { errorMessage } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { Segments } from "../shared/ui/Segments";
import { useDebouncedValue } from "../shared/hooks/useDebouncedValue";
import { TableActions } from "../shared/ui/TableActions";

const PAGE_SIZE = 10;
const dateOnly = (iso: string) => iso.slice(0, 10);

const PARTY_FILTER_OPTIONS = [
  { value: "all", label: "Hamısı" },
  { value: "vendor", label: "Tədarükçü" },
  { value: "customer", label: "Müştəri" },
] as const;

const PARTY_KIND_OPTIONS = [
  { value: "vendor", label: "Tədarükçü" },
  { value: "customer", label: "Müştəri" },
] as const;

function nextYear() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function MuqavilelerView() {
  const auth = useAuth();
  const canManage = useCanDoEverything();
  const router = useRouter();
  const [contracts, setContracts] = useState<ContractListItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [partyFilter, setPartyFilter] = useState<"all" | "vendor" | "customer">("all");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  // A new search term restarts pagination from the first page.
  const filterSignature = JSON.stringify([searchTerm, partyFilter]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated") return;

    // Tərəf filtri: tədarükçü müqavilələrində vendorId, müştəri müqavilələrində customerId dolu olur.
    const filters: QueryFilter[] | undefined =
      partyFilter === "all"
        ? undefined
        : [
            {
              columnName: partyFilter === "vendor" ? "vendorId" : "customerId",
              comparison: QueryComparisonType.IsNotNull,
            },
          ];

    searchContracts(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      filters,
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setContracts(res.contracts);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, partyFilter, pageNumber, reloadKey]);

  if (auth.status !== "authenticated") return null;

  if (error && !contracts) {
    return (
      <div className="panel-denied">
        <h2>Məlumat alınmadı</h2>
        <p>{error}</p>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder="Axtar (müqavilə nömrəsi, qeyd…)"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Segments
          label="Müqavilə tərəfi"
          value={partyFilter}
          onChange={setPartyFilter}
          options={PARTY_FILTER_OPTIONS}
        />
        {canManage && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setCreateOpen(true)}>
            + Yeni müqavilə
          </button>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      {!contracts ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nömrə</th>
                <th>Tərəf</th>
                <th>Müddət</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {contracts.length === 0 && (
                <tr>
                  <td colSpan={5}>Nəticə tapılmadı.</td>
                </tr>
              )}
              {contracts.map((c) => {
                const status = contractStatusFromOrdinal(c.status);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link className="owner-link" href={`/panel/muqavileler/${c.id}`}>
                        {c.number}
                      </Link>
                    </td>
                    <td>
                      <EntityLink href={partyHref(c)}>{c.vendorName ?? c.customerName}</EntityLink>
                      <span className="vendor-cell-sub">{c.customerId ? "Müştəri" : "Tədarükçü"}</span>
                    </td>
                    <td>
                      {dateOnly(c.startDate)} — {dateOnly(c.endDate)}
                    </td>
                    <td>
                      <span className={`panel-role-tag${status === "Active" && !c.isExpired ? "" : " panel-role-tag-inactive"}`}>
                        {CONTRACT_STATUS_LABELS[status]}
                      </span>
                      {c.isExpired && status === "Active" && (
                        <>
                          {" "}
                          <span className="panel-role-tag panel-role-tag-inactive">Müddəti bitib</span>
                        </>
                      )}
                    </td>
                    <td>
                      <TableActions>
                        <Link
                          className="panel-btn panel-btn-sm"
                          style={{ display: "inline-block" }}
                          href={`/panel/muqavileler/${c.id}`}
                        >
                          Aç
                        </Link>
                      </TableActions>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pagination page={pageNumber} pageCount={pageCount} onChange={setPageNumber} label={<>Cəmi {totalCount} müqavilə — səhifə {pageNumber}/{pageCount}</>} />
        </div>
      )}

      {createOpen && (
        <CreateContractModal
          onClose={() => setCreateOpen(false)}
          onSaved={(contractId) => {
            setCreateOpen(false);
            setReloadKey((k) => k + 1);
            // Yeni müqavilə "Hazırlanır" statusunda yaranır — istifadəçi dərhal
            // xidmətləri əlavə edib aktivləşdirə bilsin deyə detal səhifəsinə keçirik.
            if (contractId) router.push(`/panel/muqavileler/${contractId}`);
          }}
        />
      )}
    </div>
  );
}

function CreateContractModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (contractId: string) => void;
}) {
  const auth = useAuth();
  const [partyKind, setPartyKind] = useState<"vendor" | "customer">("vendor");
  const [vendors, setVendors] = useState<VendorListResult[] | null>(null);
  const [vendorId, setVendorId] = useState("");
  const [customers, setCustomers] = useState<CustomerListResult[] | null>(null);
  const [customerId, setCustomerId] = useState("");
  const [number, setNumber] = useState("");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(nextYear);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchVendors(auth.accessToken, { pageSize: 200 })
      .then((res) => setVendors(res.vendors.filter((v) => v.isActive)))
      .catch((err) => setError(errorMessage(err)));
    searchCustomers(auth.accessToken, { pageSize: 200 })
      .then((res) => setCustomers(res.customers.filter((c) => c.isActive)))
      .catch((err) => setError(errorMessage(err)));
  }, [auth]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (partyKind === "vendor" && !vendorId) {
      setError("Tədarükçü seçin.");
      return;
    }
    if (partyKind === "customer" && !customerId) {
      setError("Müştəri seçin.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const contractId = await createContract(accessToken, {
        number,
        vendorId: partyKind === "vendor" ? vendorId : null,
        customerId: partyKind === "customer" ? customerId : null,
        startDate,
        endDate,
        note: note || null,
      });
      onSaved(contractId);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Yeni müqavilə" onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="contract-number">Müqavilə nömrəsi</label>
          <input
            id="contract-number"
            required
            placeholder="2026/045"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label>Müqavilə tərəfi</label>
          <Segments
            label="Müqavilə tərəfi"
            value={partyKind}
            onChange={setPartyKind}
            options={PARTY_KIND_OPTIONS}
          />
        </div>
        {partyKind === "customer" ? (
          <div className="form-field">
            <label htmlFor="contract-customer">Müştəri</label>
            {customers === null ? (
              <p className="panel-page-lead">Müştərilər yüklənir…</p>
            ) : customers.length === 0 ? (
              <p className="panel-page-lead">
                Aktiv müştəri yoxdur — əvvəlcə «Müştərilər» bölməsindən biri əlavə edin.
              </p>
            ) : (
              <SearchableSelect
                options={customers.map((c) => ({
                  value: c.id,
                  label: c.name,
                  sublabel: c.voen ?? undefined,
                }))}
                value={customerId}
                onChange={setCustomerId}
                placeholder="Müştəri seçin…"
              />
            )}
          </div>
        ) : (
        <div className="form-field">
          <label htmlFor="contract-vendor">Tədarükçü</label>
          {vendors === null ? (
            <p className="panel-page-lead">Tədarükçülər yüklənir…</p>
          ) : vendors.length === 0 ? (
            <p className="panel-page-lead">
              Aktiv tədarükçü yoxdur — əvvəlcə «Tədarükçülər» bölməsindən biri əlavə edin.
            </p>
          ) : (
            <SearchableSelect
              options={vendors.map((v) => ({
                value: v.id,
                label: v.name,
                sublabel: v.voen ?? undefined,
              }))}
              value={vendorId}
              onChange={setVendorId}
              placeholder="Tədarükçü seçin…"
            />
          )}
        </div>
        )}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="contract-start">Başlanğıc tarixi</label>
            <DateInput
              id="contract-start"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="contract-end">Bitmə tarixi</label>
            <DateInput
              id="contract-end"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="contract-note">Qeyd</label>
          <textarea id="contract-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            Ləğv et
          </button>
          <button
            type="submit"
            className="panel-btn panel-btn-primary"
            disabled={
              saving ||
              (partyKind === "vendor" ? !vendors || vendors.length === 0 : !customers || customers.length === 0)
            }
          >
            {saving ? "Saxlanılır…" : "Yarat"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
