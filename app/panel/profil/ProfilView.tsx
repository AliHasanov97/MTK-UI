"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatDateTime } from "../../lib/format";
import { getCurrentUser } from "../../lib/api/identity";
import { getOwnerByUserId, type Owner } from "../../lib/api/owners";
import { GARAGE_TYPE_LABELS, type GarageTypeKey } from "../../lib/api/garages";
import { BalanceTag, OwnerChargesPanel, OwnerPaymentsPanel, formatSigned, useCreatedBy } from "../shared/finance";
import { getOwnerBalance, getPropertyBalance, searchPayments } from "../../lib/api/payments";
import { QueryComparisonType, SortDirection } from "../../lib/api/buildings";
import { createErrorMessages } from "../shared/errors";
import { useAccessToken } from "../shared/hooks/useAccessToken";

type Tab = "apartments" | "garages" | "charges" | "payments";

const errorMessage = createErrorMessages({
  notFound: "Sizin adınıza bağlı sahib qeydi tapılmadı. Zəhmət olmasa idarəçi ilə əlaqə saxlayın.",
});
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
  }, [authToken]);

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
        <h2>Məlumat alınmadı</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!owner) {
    return <p className="panel-page-lead">Yüklənir…</p>;
  }

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "apartments", label: "Mənzillərim", count: owner.apartments.length },
    { key: "garages", label: "Qarajlarım", count: owner.garages.length },
    { key: "charges", label: "Haqlar" },
    { key: "payments", label: "Ödənişlər" },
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
            {owner.isActive ? "Aktiv" : "Deaktiv"}
          </span>
        </div>
        <div className="owner-hero-stats">
          <div className="owner-hero-stat">
            <span className="owner-stat-label">Ümumi balans</span>
            <strong
              className={
                ownerBalance < 0 ? "owner-balance-tag-debt" : ownerBalance > 0 ? "owner-balance-tag-credit" : ""
              }
            >
              {formatSigned(ownerBalance)}
            </strong>
            {balanceCreatedBy && <span className="payment-document-byline">Əməliyyatı icra etdi: {balanceCreatedBy}</span>}
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">Son ödəniş</span>
            <strong>{formatDateTime(lastPaymentDate)}</strong>
          </div>
        </div>
      </div>

      <div className="hr-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`hr-tab ${tab === t.key ? "hr-tab-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.count !== undefined && ` (${t.count})`}
          </button>
        ))}
      </div>

      {tab === "apartments" && (
        <section className="panel-card owner-section-card">
          <h4>
            <span className="panel-card-icon owner-section-icon">⌂</span>
            Mənzillərim
          </h4>
          {owner.apartments.length === 0 ? (
            <p className="panel-page-lead">Adınıza heç bir mənzil qeydə alınmayıb.</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bina</th>
                    <th>Nömrə</th>
                    <th>Mərtəbə</th>
                    <th>Otaq</th>
                    <th>Sahə (m²)</th>
                    <th>Status</th>
                    <th>Balans</th>
                  </tr>
                </thead>
                <tbody>
                  {owner.apartments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.building.name}</td>
                      <td>
                        <Link className="owner-link" href={`/panel/binalar/menzil/${a.id}`}>
                          {a.apartmentNumber}
                        </Link>
                      </td>
                      <td>{a.floor}</td>
                      <td>{a.roomCount}</td>
                      <td>{a.areaSquareMeters}</td>
                      <td>
                        <span className="panel-role-tag">{a.status}</span>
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
            Qarajlarım
          </h4>
          {owner.garages.length === 0 ? (
            <p className="panel-page-lead">Adınıza heç bir qaraj qeydə alınmayıb.</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nömrə</th>
                    <th>Növ</th>
                    <th>Qeyd</th>
                    <th>Balans</th>
                  </tr>
                </thead>
                <tbody>
                  {owner.garages.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <Link className="owner-link" href={`/panel/binalar/qaraj/${g.id}`}>
                          {g.garageNumber}
                        </Link>
                      </td>
                      <td>{GARAGE_TYPE_LABELS[g.type as GarageTypeKey] ?? g.type}</td>
                      <td>{g.description ?? "—"}</td>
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
