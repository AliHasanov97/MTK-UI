"use client";

import { useEffect, useState } from "react";
import { formatDateTime } from "../../../lib/format";
import { QueryComparisonType, SortDirection } from "../../../lib/api/buildings";
import {
  CHARGE_STATUS_LABELS,
  chargeStatusFromOrdinal,
  searchCharges,
  searchPayments,
  type ChargeResponse,
  type PaymentResponse,
} from "../../../lib/api/payments";
import { EntityLink, propertyHref } from "../../EntityLinks";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { chargeDescription, chargeStatusTagClass } from "./helpers";
import { ChargeDetailModal, PaymentDetailModal } from "./modals";

const OWNER_PANEL_PAGE_SIZE = 8;

/**
 * Owner-level Haqqlar list, server-side searched + paginated through the
 * existing /charges/search endpoint (filtered to this owner via PartyId —
 * the entity's real column name; ChargeResponse.ownerId is just the DTO
 * field). Used on the owner's own "Mənim profilim" page, where plain
 * getChargesByOwner + ChargesTable would otherwise dump every charge ever
 * issued into one unpaginated table.
 */
export function OwnerChargesPanel({ accessToken, ownerId }: { accessToken: string; ownerId: string }) {
  const [items, setItems] = useState<ChargeResponse[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [openCharge, setOpenCharge] = useState<ChargeResponse | null>(null);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const [prevSearchTerm, setPrevSearchTerm] = useState(searchTerm);
  if (searchTerm !== prevSearchTerm) {
    setPrevSearchTerm(searchTerm);
    setPage(1);
  }

  useEffect(() => {
    searchCharges(accessToken, {
      filters: [{ columnName: "OwnerId", comparison: QueryComparisonType.Equals, value: ownerId }],
      sortCriteria: { columnName: "CreatedAt", direction: SortDirection.Descending },
      searchTerm: searchTerm || undefined,
      page: page - 1,
      pageSize: OWNER_PANEL_PAGE_SIZE,
    }).then((res) => {
      setItems(res.charges);
      setTotalCount(res.totalCount);
    });
  }, [accessToken, ownerId, searchTerm, page]);

  const pageCount = Math.max(1, Math.ceil(totalCount / OWNER_PANEL_PAGE_SIZE));

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">₼</span>
        Haqqlar
      </h4>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder="Axtar (təsvir, dövr…)"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>
      {items === null ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : items.length === 0 ? (
        <p className="panel-page-lead">Nəticə tapılmadı.</p>
      ) : (
        <>
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Əmlak</th>
                  <th>Təsvir</th>
                  <th>Tarix</th>
                  <th>Qalıq (₼)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => {
                  const remaining = c.amount - c.paidAmount;
                  return (
                    <tr key={c.id} className="data-table-row-clickable" onClick={() => setOpenCharge(c)}>
                      <td className="owner-charge-col-property"><EntityLink href={propertyHref(c)}>{c.propertyLabel}</EntityLink></td>
                      <td className="owner-charge-col-desc">{chargeDescription(c)}</td>
                      <td>{formatDateTime(c.createdAt)}</td>
                      <td className={remaining > 0.005 ? "owner-balance-tag-debt" : undefined}>
                        {remaining.toFixed(2)}
                      </td>
                      <td>
                        <span
                          className={`panel-role-tag ${chargeStatusTagClass(chargeStatusFromOrdinal(c.status))}`}
                        >
                          {CHARGE_STATUS_LABELS[chargeStatusFromOrdinal(c.status)]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="panel-pagination panel-pagination-bordered">
            <span>
              Cəmi {totalCount} haqq — səhifə {page}/{pageCount}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Əvvəlki
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Növbəti
              </button>
            </div>
          </div>
        </>
      )}
      {openCharge && (
        <ChargeDetailModal accessToken={accessToken} charge={openCharge} onClose={() => setOpenCharge(null)} />
      )}
    </section>
  );
}

/**
 * Owner-level Ödənişlər list — same server-side search + pagination
 * approach as OwnerChargesPanel, via /payments/search filtered by PartyId.
 */
export function OwnerPaymentsPanel({
  accessToken,
  ownerId,
}: {
  accessToken: string;
  ownerId: string;
}) {
  const [items, setItems] = useState<PaymentResponse[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [openPayment, setOpenPayment] = useState<PaymentResponse | null>(null);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const [prevSearchTerm, setPrevSearchTerm] = useState(searchTerm);
  if (searchTerm !== prevSearchTerm) {
    setPrevSearchTerm(searchTerm);
    setPage(1);
  }

  useEffect(() => {
    searchPayments(accessToken, {
      filters: [{ columnName: "OwnerId", comparison: QueryComparisonType.Equals, value: ownerId }],
      sortCriteria: { columnName: "PaymentDate", direction: SortDirection.Descending },
      searchTerm: searchTerm || undefined,
      page: page - 1,
      pageSize: OWNER_PANEL_PAGE_SIZE,
    }).then((res) => {
      setItems(res.payments);
      setTotalCount(res.totalCount);
    });
  }, [accessToken, ownerId, searchTerm, page]);

  const pageCount = Math.max(1, Math.ceil(totalCount / OWNER_PANEL_PAGE_SIZE));

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">₼</span>
        Ödənişlər
      </h4>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder="Axtar (qeyd…)"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>
      {items === null ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : items.length === 0 ? (
        <p className="panel-page-lead">Nəticə tapılmadı.</p>
      ) : (
        <>
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ödəniş tarixi</th>
                  <th>Əmlak</th>
                  <th>Məbləğ (₼)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => {
                  return (
                    <tr key={p.id} className="data-table-row-clickable" onClick={() => setOpenPayment(p)}>
                      <td>{formatDateTime(p.paymentDate)}</td>
                      <td><EntityLink href={propertyHref(p)}>{p.propertyLabel}</EntityLink></td>
                      <td>{p.amount.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="panel-pagination panel-pagination-bordered">
            <span>
              Cəmi {totalCount} ödəniş — səhifə {page}/{pageCount}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Əvvəlki
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Növbəti
              </button>
            </div>
          </div>
        </>
      )}
      {openPayment && (
        <PaymentDetailModal accessToken={accessToken} payment={openPayment} onClose={() => setOpenPayment(null)} />
      )}
    </section>
  );
}
