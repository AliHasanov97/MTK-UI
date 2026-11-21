"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { QueryComparisonType, SortDirection } from "../../../lib/api/buildings";
import {
  chargeStatusFromOrdinal,
  searchCharges,
  searchPayments,
  type ChargeResponse,
  type PaymentResponse,
} from "../../../lib/api/payments";
import { EntityLink, propertyHref } from "../../EntityLinks";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePanelFormat } from "../format";
import { chargeStatusTagClass, useChargeDescription } from "./helpers";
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
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  const describeCharge = useChargeDescription();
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
        {t("charges.title")}
      </h4>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("ownerCharges.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>
      {items === null ? (
        <p className="panel-page-lead">{t("ownerCharges.loading")}</p>
      ) : items.length === 0 ? (
        <p className="panel-page-lead">{t("ownerCharges.empty")}</p>
      ) : (
        <>
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("charges.colProperty")}</th>
                  <th>{t("charges.colDescription")}</th>
                  <th>{t("charges.colDate")}</th>
                  <th>{t("charges.colRemaining")}</th>
                  <th>{t("charges.colStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => {
                  const remaining = c.amount - c.paidAmount;
                  const status = chargeStatusFromOrdinal(c.status);
                  return (
                    <tr key={c.id} className="data-table-row-clickable" onClick={() => setOpenCharge(c)}>
                      <td className="owner-charge-col-property"><EntityLink href={propertyHref(c)}>{c.propertyLabel}</EntityLink></td>
                      <td className="owner-charge-col-desc">{describeCharge(c)}</td>
                      <td>{fmt.dateTime(c.createdAt)}</td>
                      <td className={remaining > 0.005 ? "owner-balance-tag-debt" : undefined}>
                        {fmt.money(remaining)}
                      </td>
                      <td>
                        <span
                          className={`panel-role-tag ${chargeStatusTagClass(status)}`}
                        >
                          {t.has(`status.${status}`) ? t(`status.${status}`) : status}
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
              {t("ownerCharges.total", { count: totalCount, page, pages: pageCount })}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t("ownerCharges.prev")}
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                {t("ownerCharges.next")}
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
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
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
        {t("payments.title")}
      </h4>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("ownerPayments.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>
      {items === null ? (
        <p className="panel-page-lead">{t("ownerPanels.loading")}</p>
      ) : items.length === 0 ? (
        <p className="panel-page-lead">{t("ownerPanels.empty")}</p>
      ) : (
        <>
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("payments.colDate")}</th>
                  <th>{t("charges.colProperty")}</th>
                  <th>{t("payments.colAmount")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => {
                  return (
                    <tr key={p.id} className="data-table-row-clickable" onClick={() => setOpenPayment(p)}>
                      <td>{fmt.dateTime(p.paymentDate)}</td>
                      <td><EntityLink href={propertyHref(p)}>{p.propertyLabel}</EntityLink></td>
                      <td>{fmt.money(p.amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="panel-pagination panel-pagination-bordered">
            <span>
              {t("ownerPayments.total", { count: totalCount, page, pages: pageCount })}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t("ownerCharges.prev")}
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm"
                disabled={page >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                {t("ownerCharges.next")}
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
