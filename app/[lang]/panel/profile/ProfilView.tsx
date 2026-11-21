"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getCurrentUser } from "../../lib/api/identity";
import { getOwnerByUserId, type Owner } from "../../lib/api/owners";
import { type GarageTypeKey } from "../../lib/api/garages";
import { BalanceTag, OwnerChargesPanel, OwnerPaymentsPanel, formatSigned, useCreatedBy } from "../shared/finance";
import { getOwnerBalance, getPropertyBalance, searchPayments } from "../../lib/api/payments";
import { QueryComparisonType, SortDirection } from "../../lib/api/buildings";
import { useErrorMessages } from "../shared/errors";
import { useAccessToken } from "../shared/hooks/useAccessToken";
import { usePanelFormat } from "../shared/format";

type Tab = "apartments" | "garages" | "charges" | "payments";

function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

// Sahibin öz məlumatını göstərir. Mənzil/qaraj sətirləri öz detal
// səhifəsinə keçid verir (/menzil/[id], /qaraj/[id]) — həmin səhifələr
// özləri "bu, həqiqətən mənimdir?" yoxlaması aparır (useMyOwnerId), ona görə
// burdan başqa sakinin əmlakına keçid açılma riski yoxdur.
//
// Haqqlar/Ödənişlər OwnerChargesPanel/OwnerPaymentsPanel ilə göstərilir —
// bunlar özləri server-side axtarış+səhifələmə aparır (PartyId filtri ilə
// mövcud /search endpoint-lərindən istifadə edir), çünki illər üzrə yığılan
// tam siyahını bir dəfəyə çəkib göstərmək səhifəni ağırlaşdırır.
export function ProfilView() {
  const t = useTranslations("panel.profile");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const locale = useLocale();
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ notFound: t("ownerNotFound") });
  const authToken = useAccessToken();
  const [owner, setOwner] = useState<Owner | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("apartments");
  const [ownerBalance, setOwnerBalance] = useState(0);
  const [ownerBalanceId, setOwnerBalanceId] = useState("");
  const [lastPaymentDate, setLastPaymentDate] = useState<string | null>(null);
  const [propertyBalances, setPropertyBalances] = useState<Record<string, number>>({});
  const balanceCreatedBy = useCreatedBy(
    !!authToken ? authToken : "",
    "OwnerBalance",
    ownerBalanceId,
  );

  const load = useCallback(() => {
    if (!authToken) return;
    getCurrentUser(authToken)
      .then((user) => getOwnerByUserId(authToken, user.id))
      .then((res) => {
        setOwner(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const loadSummary = useCallback(() => {
    if (!authToken || !owner) return;
    getOwnerBalance(authToken, owner.id)
      .then((balance) => {
        setOwnerBalance(balance.currentBalance);
        setOwnerBalanceId(balance.id);
      })
      .catch(() => {
        // Surfaced via the hero stat defaulting to 0; not worth a page-level error.
      });
    searchPayments(authToken, {
      filters: [{ columnName: "OwnerId", comparison: QueryComparisonType.Equals, value: owner.id }],
      sortCriteria: { columnName: "PaymentDate", direction: SortDirection.Descending },
      page: 0,
      pageSize: 1,
    })
      .then((res) => setLastPaymentDate(res.payments[0]?.paymentDate ?? null))
      .catch(() => {
        // Surfaced via the hero stat staying empty.
      });
  }, [authToken, owner]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const loadPropertyBalances = useCallback(() => {
    if (!authToken || !owner) return;
    const propertyIds = [...owner.apartments.map((a) => a.id), ...owner.garages.map((g) => g.id)];
    if (propertyIds.length === 0) {
      Promise.resolve().then(() => setPropertyBalances({}));
      return;
    }
    Promise.all(
      propertyIds.map((id) =>
        getPropertyBalance(authToken, id).then((b) => [id, b.currentBalance] as const),
      ),
    )
      .then((pairs) => setPropertyBalances(Object.fromEntries(pairs)))
      .catch(() => {
        // Surfaced via the per-row BalanceTag defaulting to 0; not worth a page-level error.
      });
  }, [authToken, owner]);

  useEffect(() => {
    loadPropertyBalances();
  }, [loadPropertyBalances]);

  if (!authToken) return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!owner) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  const statusLabel = (value: string) =>
    t.has(`status.${value}`) ? t(`status.${value}`) : value;
  const garageTypeLabel = (value: string) =>
    t.has(`garageTypes.${value}`) ? t(`garageTypes.${value}`) : value;

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "apartments", label: t("tabs.apartments"), count: owner.apartments.length },
    { key: "garages", label: t("tabs.garages"), count: owner.garages.length },
    { key: "charges", label: t("tabs.charges") },
    { key: "payments", label: t("tabs.payments") },
  ];

  return (
    <div className="owner-dashboard">
      <div className="owner-hero">
        <div className="owner-hero-top">
          <div className="owner-avatar">{initials(owner.fullName)}</div>
          <div className="owner-hero-body">
            <h2>{owner.fullName}</h2>
            <div className="owner-hero-meta">
              <span>{owner.email}</span>
              <span>{owner.phoneNumber}</span>
            </div>
          </div>
          <span className={`panel-role-tag${owner.isActive ? "" : " panel-role-tag-inactive"}`}>
            {owner.isActive ? t("active") : t("inactive")}
          </span>
        </div>
        <div className="owner-hero-stats">
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("totalBalance")}</span>
            <strong
              className={
                ownerBalance < 0 ? "owner-balance-tag-debt" : ownerBalance > 0 ? "owner-balance-tag-credit" : ""
              }
            >
              {formatSigned(ownerBalance, locale)}
            </strong>
            {balanceCreatedBy && (
              <span className="payment-document-byline">{t("createdBy", { name: balanceCreatedBy })}</span>
            )}
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("lastPayment")}</span>
            <strong>{fmt.dateTime(lastPaymentDate)}</strong>
          </div>
        </div>
      </div>

      <div className="hr-tabs" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`hr-tab ${tab === item.key ? "hr-tab-active" : ""}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            {item.count !== undefined && ` (${item.count})`}
          </button>
        ))}
      </div>

      {tab === "apartments" && (
        <section className="panel-card owner-section-card">
          <h4>
            <span className="panel-card-icon owner-section-icon">⌂</span>
            {t("apartments.title")}
          </h4>
          {owner.apartments.length === 0 ? (
            <p className="panel-page-lead">{t("apartments.empty")}</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("table.building")}</th>
                    <th>{t("table.number")}</th>
                    <th>{t("table.floor")}</th>
                    <th>{t("table.room")}</th>
                    <th>{t("table.area")}</th>
                    <th>{t("table.status")}</th>
                    <th>{t("table.balance")}</th>
                  </tr>
                </thead>
                <tbody>
                  {owner.apartments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.building.name}</td>
                      <td>
                        <Link className="owner-link" href={`/panel/buildings/apartment/${a.id}`}>
                          {a.apartmentNumber}
                        </Link>
                      </td>
                      <td>{a.floor}</td>
                      <td>{a.roomCount}</td>
                      <td>{a.areaSquareMeters}</td>
                      <td>
                        <span className="panel-role-tag">{statusLabel(a.status)}</span>
                      </td>
                      <td>
                        <BalanceTag balance={propertyBalances[a.id] ?? 0} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "garages" && (
        <section className="panel-card owner-section-card">
          <h4>
            <span className="panel-card-icon owner-section-icon">▭</span>
            {t("garages.title")}
          </h4>
          {owner.garages.length === 0 ? (
            <p className="panel-page-lead">{t("garages.empty")}</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("table.number")}</th>
                    <th>{t("table.type")}</th>
                    <th>{t("table.note")}</th>
                    <th>{t("table.balance")}</th>
                  </tr>
                </thead>
                <tbody>
                  {owner.garages.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <Link className="owner-link" href={`/panel/buildings/garage/${g.id}`}>
                          {g.garageNumber}
                        </Link>
                      </td>
                      <td>{garageTypeLabel(g.type as GarageTypeKey)}</td>
                      <td>{g.description ?? tc("emptyValue")}</td>
                      <td>
                        <BalanceTag balance={propertyBalances[g.id] ?? 0} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "charges" && <OwnerChargesPanel accessToken={authToken} ownerId={owner.id} />}
      {tab === "payments" && <OwnerPaymentsPanel accessToken={authToken} ownerId={owner.id} />}
    </div>
  );
}
