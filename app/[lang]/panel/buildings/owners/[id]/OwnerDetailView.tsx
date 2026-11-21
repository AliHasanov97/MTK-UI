"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../../lib/auth/roles";
import { getOwnerById, linkOwnerToUser, type Owner } from "../../../../lib/api/owners";
import type { UserSummary } from "../../../../lib/api/identity";
import { Modal } from "../../../Modal";
import { UserPicker } from "../../UserPicker";
import {
  BalanceTag,
  ChargesTable,
  PaymentsTable,
  PayButton,
  formatSigned,
  lastPaymentDate,
  useCreatedBy as usePaymentsCreatedBy,
} from "../../../shared/finance";
import {
  getChargesByOwner,
  getOwnerBalance,
  getPaymentsByOwner,
  getPropertyBalance,
  type ChargeResponse,
} from "../../../../lib/api/payments";
import { useCreatedBy } from "../../auditHooks";
import { EntityLink, entityHref } from "../../../EntityLinks";
import { useErrorMessages } from "../../../shared/errors";
import { usePanelFormat } from "../../../shared/format";

type Tab = "apartments" | "garages" | "charges" | "payments";
function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function OwnerDetailView({ ownerId }: { ownerId: string }) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ notFound: t("ownerNotFound") });
  const canManage = useCanDoEverything();
  const [owner, setOwner] = useState<Owner | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [tab, setTab] = useState<Tab>("apartments");
  const [charges, setCharges] = useState<ChargeResponse[]>([]);
  const [payments, setPayments] = useState<Awaited<ReturnType<typeof getPaymentsByOwner>>>([]);
  const [ownerBalance, setOwnerBalance] = useState(0);
  const [ownerBalanceId, setOwnerBalanceId] = useState("");
  const [propertyBalances, setPropertyBalances] = useState<Record<string, number>>({});
  const createdBy = useCreatedBy(auth.status === "authenticated" ? auth.accessToken : "", "Owner", owner?.id ?? "");
  const balanceCreatedBy = usePaymentsCreatedBy(
    auth.status === "authenticated" ? auth.accessToken : "",
    "OwnerBalance",
    ownerBalanceId,
  );

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    getOwnerById(auth.accessToken, ownerId)
      .then((res) => {
        setOwner(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, ownerId]);

  useEffect(() => {
    load();
  }, [load]);

  const loadFinance = useCallback(() => {
    if (auth.status !== "authenticated") return;
    Promise.all([
      getChargesByOwner(auth.accessToken, ownerId),
      getPaymentsByOwner(auth.accessToken, ownerId),
      getOwnerBalance(auth.accessToken, ownerId),
    ])
      .then(([chargeList, paymentList, balance]) => {
        setCharges(chargeList);
        setPayments(paymentList);
        setOwnerBalance(balance.currentBalance);
        setOwnerBalanceId(balance.id);
      })
      .catch(() => {
        // Surfaced via the empty tables; the page's primary error state is the owner fetch above.
      });
  }, [auth, ownerId]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  // Needs owner.apartments/garages for their ids, so it waits on `owner` rather
  // than firing off ownerId alone like loadFinance does.
  const loadPropertyBalances = useCallback(() => {
    if (auth.status !== "authenticated" || !owner) return;
    const propertyIds = [...owner.apartments.map((a) => a.id), ...owner.garages.map((g) => g.id)];
    if (propertyIds.length === 0) {
      Promise.resolve().then(() => setPropertyBalances({}));
      return;
    }
    Promise.all(
      propertyIds.map((id) =>
        getPropertyBalance(auth.accessToken, id).then((b) => [id, b.currentBalance] as const),
      ),
    )
      .then((pairs) => setPropertyBalances(Object.fromEntries(pairs)))
      .catch(() => {
        // Surfaced via the per-row BalanceTag defaulting to 0; not worth a page-level error.
      });
  }, [auth, owner]);

  useEffect(() => {
    loadPropertyBalances();
  }, [loadPropertyBalances]);

  const reloadAll = useCallback(() => {
    loadFinance();
    loadPropertyBalances();
  }, [loadFinance, loadPropertyBalances]);

  if (auth.status !== "authenticated") return null;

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

  const lastPayment = lastPaymentDate(payments);
  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "apartments", label: t("ownerDetail.tabApartments"), count: owner.apartments.length },
    { key: "garages", label: t("ownerDetail.tabGarages"), count: owner.garages.length },
    { key: "charges", label: t("ownerDetail.tabCharges"), count: charges.length },
    { key: "payments", label: t("ownerDetail.tabPayments"), count: payments.length },
  ];

  return (
    <div className="owner-dashboard">
      <Link className="owner-back-link" href="/panel/buildings">
        ← {t("backToApartments")}
      </Link>

      <div className="owner-hero">
        <div className="owner-hero-top">
          <div className="owner-avatar">{initials(owner.fullName)}</div>
          <div className="owner-hero-body">
            <h2>{owner.fullName}</h2>
            <div className="owner-hero-meta">
              <span>{owner.email}</span>
              <span>{owner.phoneNumber}</span>
              {createdBy && <span>{t("createdBy", { name: createdBy })}</span>}
              <span>
                {owner.userId ? t("ownersList.registeredUser") : t("ownerDetail.passiveOwnerNoAccount")}
              </span>
            </div>
          </div>
          {canManage && !owner.userId && (
            <button
              type="button"
              className="panel-btn panel-btn-sm panel-btn-primary"
              onClick={() => setShowLink(true)}
            >
              {t("ownerDetail.linkToAccount")}
            </button>
          )}
          <span className={`panel-role-tag${owner.isActive ? "" : " panel-role-tag-inactive"}`}>
            {owner.isActive ? t("ownersList.active") : t("ownersList.inactive")}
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
              {formatSigned(ownerBalance)}
            </strong>
            {balanceCreatedBy && <span className="payment-document-byline">{t("createdBy", { name: balanceCreatedBy })}</span>}
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("lastPayment")}</span>
            <strong>{fmt.dateTime(lastPayment)}</strong>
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
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {tab === "apartments" && (
      <section className="panel-card owner-section-card">
        <h4>
          <span className="panel-card-icon owner-section-icon">⌂</span>
          {t("apartments")}
        </h4>
        {owner.apartments.length === 0 ? (
          <p className="panel-page-lead">{t("ownerDetail.noApartments")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("building")}</th>
                  <th>{t("number")}</th>
                  <th>{t("floor")}</th>
                  <th>{t("room")}</th>
                  <th>{t("areaSqm")}</th>
                  <th>{tc("status")}</th>
                  <th>{t("balance")}</th>
                  <th>{t("action")}</th>
                </tr>
              </thead>
              <tbody>
                {owner.apartments.map((a) => (
                  <tr key={a.id}>
                    <td><EntityLink href={entityHref.building(a.building.id)}>{a.building.name}</EntityLink></td>
                    <td>
                      <Link className="owner-link" href={`/panel/buildings/apartment/${a.id}`}>
                        {a.apartmentNumber}
                      </Link>
                    </td>
                    <td>{a.floor}</td>
                    <td>{a.roomCount}</td>
                    <td>{a.areaSquareMeters}</td>
                    <td>
                      <span className="panel-role-tag">
                        {t.has(`status.${a.status}`) ? t(`status.${a.status}`) : a.status}
                      </span>
                    </td>
                    <td>
                      <BalanceTag balance={propertyBalances[a.id] ?? 0} />
                    </td>
                    <td>
                      <PayButton
                        ownerId={owner.id}
                        propertyId={a.id}
                        propertyType="Apartment"
                        balance={propertyBalances[a.id] ?? 0}
                        onPaid={reloadAll}
                      />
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
      <div className="owner-fluid-row">
        <section className="panel-card owner-section-card">
          <h4>
            <span className="panel-card-icon owner-section-icon">▭</span>
            {t("garages")}
          </h4>
          {owner.garages.length === 0 ? (
            <p className="panel-page-lead">{t("ownerDetail.noGarages")}</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("number")}</th>
                    <th>{tc("type")}</th>
                    <th>{tc("notes")}</th>
                    <th>{t("balance")}</th>
                    <th>{t("action")}</th>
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
                      <td>
                        {t.has(`garageType.${g.type}`) ? t(`garageType.${g.type}`) : g.type}
                      </td>
                      <td>{g.description ?? tc("emptyValue")}</td>
                      <td>
                        <BalanceTag balance={propertyBalances[g.id] ?? 0} />
                      </td>
                      <td>
                        <PayButton
                          ownerId={owner.id}
                          propertyId={g.id}
                          propertyType="Garage"
                          balance={propertyBalances[g.id] ?? 0}
                          onPaid={reloadAll}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
      )}

      {tab === "charges" && <ChargesTable accessToken={auth.accessToken} charges={charges} />}

      {tab === "payments" && <PaymentsTable accessToken={auth.accessToken} payments={payments} />}

      {showLink && (
        <LinkToUserModal
          ownerId={owner.id}
          onClose={() => setShowLink(false)}
          onSaved={() => {
            setShowLink(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function LinkToUserModal({
  ownerId,
  onClose,
  onSaved,
}: {
  ownerId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ notFound: t("ownerNotFound") });
  const [user, setUser] = useState<UserSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await linkOwnerToUser(accessToken, ownerId, user.id);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("ownerDetail.linkToAccount")} onClose={onClose}>
      <p className="panel-page-lead">{t("ownerDetail.linkText")}</p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <UserPicker selected={user} onSelect={setUser} />
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={!user || saving}>
            {saving ? tc("saving") : t("ownerDetail.link")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
