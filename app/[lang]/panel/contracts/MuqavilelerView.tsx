"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../lib/auth/roles";
import { QueryComparisonType, type QueryFilter } from "../../lib/api/buildings";
import {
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
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { Pagination } from "../shared/ui/Pagination";
import { Segments } from "../shared/ui/Segments";
import { useDebouncedValue } from "../shared/hooks/useDebouncedValue";
import { TableActions } from "../shared/ui/TableActions";

const PAGE_SIZE = 10;

function nextYear() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function MuqavilelerView() {
  const auth = useAuth();
  const t = useTranslations("panel.contracts");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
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
  }, [auth, searchTerm, partyFilter, pageNumber, reloadKey, errorMessage]);

  if (auth.status !== "authenticated") return null;

  if (error && !contracts) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <Segments
          label={t("partyFilter")}
          value={partyFilter}
          onChange={setPartyFilter}
          options={[
            { value: "all", label: t("party.all") },
            { value: "vendor", label: t("party.vendor") },
            { value: "customer", label: t("party.customer") },
          ]}
        />
        {canManage && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setCreateOpen(true)}>
            {t("newContract")}
          </button>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      {!contracts ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("columns.number")}</th>
                <th>{t("columns.party")}</th>
                <th>{t("columns.term")}</th>
                <th>{t("columns.status")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {contracts.length === 0 && (
                <tr>
                  <td colSpan={5}>{t("noResults")}</td>
                </tr>
              )}
              {contracts.map((c) => {
                const status = contractStatusFromOrdinal(c.status);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link className="owner-link" href={`/panel/contracts/${c.id}`}>
                        {c.number}
                      </Link>
                    </td>
                    <td>
                      <EntityLink href={partyHref(c)}>{c.vendorName ?? c.customerName}</EntityLink>
                      <span className="vendor-cell-sub">{c.customerId ? t("party.customer") : t("party.vendor")}</span>
                    </td>
                    <td>
                      {fmt.date(c.startDate)} — {fmt.date(c.endDate)}
                    </td>
                    <td>
                      <span className={`panel-role-tag${status === "Active" && !c.isExpired ? "" : " panel-role-tag-inactive"}`}>
                        {statusLabel(status)}
                      </span>
                      {c.isExpired && status === "Active" && (
                        <>
                          {" "}
                          <span className="panel-role-tag panel-role-tag-inactive">{t("expired")}</span>
                        </>
                      )}
                    </td>
                    <td>
                      <TableActions>
                        <Link
                          className="panel-btn panel-btn-sm"
                          style={{ display: "inline-block" }}
                          href={`/panel/contracts/${c.id}`}
                        >
                          {t("open")}
                        </Link>
                      </TableActions>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pagination
            page={pageNumber}
            pageCount={pageCount}
            onChange={setPageNumber}
            label={t("pagination", { count: totalCount, page: pageNumber, pages: pageCount })}
          />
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
            if (contractId) router.push(`/panel/contracts/${contractId}`);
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
  const t = useTranslations("panel.contracts");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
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
  }, [auth, errorMessage]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (partyKind === "vendor" && !vendorId) {
      setError(t("create.selectVendor"));
      return;
    }
    if (partyKind === "customer" && !customerId) {
      setError(t("create.selectCustomer"));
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
    <Modal title={t("create.title")} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="contract-number">{t("create.number")}</label>
          <input
            id="contract-number"
            required
            placeholder="2026/045"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label>{t("create.partyLabel")}</label>
          <Segments
            label={t("create.partyLabel")}
            value={partyKind}
            onChange={setPartyKind}
            options={[
              { value: "vendor", label: t("party.vendor") },
              { value: "customer", label: t("party.customer") },
            ]}
          />
        </div>
        {partyKind === "customer" ? (
          <div className="form-field">
            <label htmlFor="contract-customer">{t("create.customer")}</label>
            {customers === null ? (
              <p className="panel-page-lead">{t("create.loadingCustomers")}</p>
            ) : customers.length === 0 ? (
              <p className="panel-page-lead">{t("create.noActiveCustomers")}</p>
            ) : (
              <SearchableSelect
                options={customers.map((c) => ({
                  value: c.id,
                  label: c.name,
                  sublabel: c.voen ?? undefined,
                }))}
                value={customerId}
                onChange={setCustomerId}
                placeholder={t("create.customerPlaceholder")}
              />
            )}
          </div>
        ) : (
        <div className="form-field">
          <label htmlFor="contract-vendor">{t("create.vendor")}</label>
          {vendors === null ? (
            <p className="panel-page-lead">{t("create.loadingVendors")}</p>
          ) : vendors.length === 0 ? (
            <p className="panel-page-lead">{t("create.noActiveVendors")}</p>
          ) : (
            <SearchableSelect
              options={vendors.map((v) => ({
                value: v.id,
                label: v.name,
                sublabel: v.voen ?? undefined,
              }))}
              value={vendorId}
              onChange={setVendorId}
              placeholder={t("create.vendorPlaceholder")}
            />
          )}
        </div>
        )}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="contract-start">{t("create.startDate")}</label>
            <DateInput
              id="contract-start"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="contract-end">{t("create.endDate")}</label>
            <DateInput
              id="contract-end"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="contract-note">{t("create.note")}</label>
          <textarea id="contract-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button
            type="submit"
            className="panel-btn panel-btn-primary"
            disabled={
              saving ||
              (partyKind === "vendor" ? !vendors || vendors.length === 0 : !customers || customers.length === 0)
            }
          >
            {saving ? tc("saving") : tc("create")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
