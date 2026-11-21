"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../../../../lib/auth/AuthContext";
import { useCanDoEverything, useMyOwnerId } from "../../../../lib/auth/roles";
import {
  assignOwnerToApartment,
  getApartmentById,
  getOwnershipHistory,
  transferApartmentOwnership,
  type Apartment,
  type OwnershipHistoryDto,
} from "../../../../lib/api/buildings";
import type { OwnerListItem } from "../../../../lib/api/owners";
import { Modal } from "../../../Modal";
import { OwnerPicker } from "../../OwnerPicker";
import { useCreatedBy, useCreatedByMap } from "../../auditHooks";
import {
  ChargesTable,
  PayButton,
  formatSigned,
  lastPaymentDate,
  usePropertyDebtGate,
  usePropertyFinance,
} from "../../../shared/finance";
import { EntityLink, entityHref } from "../../../EntityLinks";
import { useErrorMessages } from "../../../shared/errors";
import { usePanelFormat } from "../../../shared/format";
export function ApartmentDetailView({ apartmentId }: { apartmentId: string }) {
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ notFound: t("apartmentNotFound") });
  const auth = useAuth();
  const canManage = useCanDoEverything();
  const { ownerId: myOwnerId, loading: myOwnerLoading } = useMyOwnerId(canManage);
  const [apartment, setApartment] = useState<Apartment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAssign, setShowAssign] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [ownershipHistory, setOwnershipHistory] = useState<OwnershipHistoryDto[]>([]);
  const createdBy = useCreatedBy(auth.status === "authenticated" ? auth.accessToken : "", "Apartment", apartmentId);
  const transferCreators = useCreatedByMap(auth.status === "authenticated" ? auth.accessToken : "", "OwnershipHistory");

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    getApartmentById(auth.accessToken, apartmentId)
      .then((res) => {
        setApartment(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, apartmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const loadOwnershipHistory = useCallback(() => {
    if (auth.status !== "authenticated") return;
    getOwnershipHistory(auth.accessToken, apartmentId)
      .then((res) => setOwnershipHistory(res))
      .catch(() => {
        // Surfaced via the empty-state message; not worth a page-level error.
      });
  }, [auth, apartmentId]);

  useEffect(() => {
    loadOwnershipHistory();
  }, [loadOwnershipHistory]);

  const { charges, payments, balance, reload: reloadFinance } = usePropertyFinance(
    auth.status === "authenticated" ? auth.accessToken : undefined,
    apartment?.currentOwner?.id,
    apartmentId,
  );

  if (auth.status !== "authenticated") return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!apartment) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  // Komandant/admin hər mənzilə baxa bilər. Sakin isə yalnız ÖZ mənzilinə —
  // başqasının id-sini URL-ə yazıb girməyə çalışsa, burada bloklanır.
  if (!canManage) {
    if (myOwnerLoading) {
      return <p className="panel-page-lead">{tc("loading")}</p>;
    }
    if (!apartment.currentOwner || apartment.currentOwner.id !== myOwnerId) {
      return (
        <div className="panel-denied">
          <h2>{t("denied")}</h2>
          <p>{t("apartmentNotYours")}</p>
        </div>
      );
    }
  }

  const statusLabel = t.has(`status.${apartment.status}`) ? t(`status.${apartment.status}`) : apartment.status;

  return (
    <div className="owner-dashboard">
      <Link className="owner-back-link" href={canManage ? "/panel/buildings" : "/panel/profile"}>
        ← {canManage ? t("backToApartments") : t("backToProfile")}
      </Link>

      <div className="owner-hero">
        <div className="owner-hero-top">
          <div className="owner-avatar">⌂</div>
          <div className="owner-hero-body">
            <h2>
              <EntityLink href={canManage ? entityHref.building(apartment.building.id) : null}>{apartment.building.name}</EntityLink>{" "}
              — {t("apartmentDetail.title", { number: apartment.apartmentNumber })}
            </h2>
            <div className="owner-hero-meta">
              <span>{t("floorLabel", { floor: apartment.floor })}</span>
              <span>{t("roomsLabel", { count: apartment.roomCount })}</span>
              <span>{t("areaValue", { area: apartment.areaSquareMeters })}</span>
              {createdBy && <span>{t("createdBy", { name: createdBy })}</span>}
            </div>
          </div>
          <span className="panel-role-tag">{statusLabel}</span>
        </div>
        <div className="owner-hero-stats">
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("balance")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <strong className={balance < 0 ? "owner-balance-tag-debt" : balance > 0 ? "owner-balance-tag-credit" : ""}>
                {formatSigned(balance)}
              </strong>
              {apartment.currentOwner && (
                <PayButton
                  ownerId={apartment.currentOwner.id}
                  propertyId={apartment.id}
                  propertyType="Apartment"
                  balance={balance}
                  onPaid={reloadFinance}
                />
              )}
            </div>
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("lastPayment")}</span>
            <strong>{fmt.dateTime(lastPaymentDate(payments))}</strong>
          </div>
        </div>
      </div>

      <section className="panel-card owner-section-card">
        <h4>
          <span className="panel-card-icon owner-section-icon">◐</span>
          {t("apartmentDetail.ownerSection")}
        </h4>
        {apartment.currentOwner ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <Link className="owner-link" href={`/panel/buildings/owners/${apartment.currentOwner.id}`}>
              {apartment.currentOwner.name}
            </Link>
            {canManage && (
              <button type="button" className="panel-btn panel-btn-sm" onClick={() => setShowTransfer(true)}>
                {t("apartmentDetail.transferOwnership")}
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <p className="panel-page-lead" style={{ margin: 0 }}>
              {t("apartmentDetail.noOwner")}
            </p>
            {canManage && (
              <button
                type="button"
                className="panel-btn panel-btn-sm panel-btn-primary"
                onClick={() => setShowAssign(true)}
              >
                {t("apartmentDetail.assignOwner")}
              </button>
            )}
          </div>
        )}
      </section>

      <section className="panel-card owner-section-card">
        <h4>
          <span className="panel-card-icon owner-section-icon">⇄</span>
          {t("apartmentDetail.ownershipHistory")}
        </h4>
        {ownershipHistory.length === 0 ? (
          <p className="panel-page-lead">{t("apartmentDetail.noOwnershipHistory")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tc("date")}</th>
                  <th>{t("apartmentDetail.previousOwner")}</th>
                  <th>{t("apartmentDetail.newOwner")}</th>
                  <th>{t("createdByHeader")}</th>
                </tr>
              </thead>
              <tbody>
                {ownershipHistory.map((h) => (
                  <tr key={h.id}>
                    <td>{fmt.dateTime(h.transferDate)}</td>
                    <td><EntityLink href={canManage && h.previousOwnerId ? entityHref.owner(h.previousOwnerId) : null}>{h.previousOwnerName}</EntityLink></td>
                    <td><EntityLink href={canManage ? entityHref.owner(h.newOwnerId) : null}>{h.newOwnerName}</EntityLink></td>
                    <td>{transferCreators[h.id] ?? tc("emptyValue")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ChargesTable accessToken={auth.accessToken} charges={charges} title={t("apartmentDetail.chargesAndPayments")} />

      {showAssign && (
        <AssignOwnerModal
          apartmentId={apartment.id}
          onClose={() => setShowAssign(false)}
          onSaved={() => {
            setShowAssign(false);
            load();
          }}
        />
      )}

      {showTransfer && (
        <TransferOwnershipModal
          apartmentId={apartment.id}
          onClose={() => setShowTransfer(false)}
          onSaved={() => {
            setShowTransfer(false);
            load();
            loadOwnershipHistory();
          }}
        />
      )}
    </div>
  );
}

function AssignOwnerModal({
  apartmentId,
  onClose,
  onSaved,
}: {
  apartmentId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const [owner, setOwner] = useState<OwnerListItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!owner) return;
    setSaving(true);
    setError(null);
    try {
      await assignOwnerToApartment(accessToken, apartmentId, owner.id);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("apartmentDetail.assignOwner")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <OwnerPicker selected={owner} onSelect={setOwner} />
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={!owner || saving}>
            {saving ? tc("saving") : t("apartmentDetail.assign")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TransferOwnershipModal({
  apartmentId,
  onClose,
  onSaved,
}: {
  apartmentId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const [owner, setOwner] = useState<OwnerListItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const accessToken = auth.status === "authenticated" ? auth.accessToken : undefined;

  // Transfer bundan əvvəl: əmlakın borcu API-dan yoxlanır — borcu olan mənzil
  // köçürülə bilməz. Hook erkən `return`-dan ƏVVƏL çağırılmalıdır (hooks qaydası).
  const debtGate = usePropertyDebtGate(accessToken, apartmentId, true);

  if (auth.status !== "authenticated") return null;

  if (debtGate.checking) {
    return (
      <Modal title={t("apartmentDetail.transferOwnership")} onClose={onClose}>
        <p className="panel-page-lead">{t("apartmentDetail.checkingDebt")}</p>
      </Modal>
   );
  }
  if (debtGate.error) {
    return (
      <Modal title={t("apartmentDetail.transferOwnership")} onClose={onClose}>
        <p className="form-error">{t("apartmentDetail.debtCheckFailed", { error: debtGate.error })}</p>
        <div className="form-actions">
          <button type="button" className="panel-btn panel-btn-primary" onClick={debtGate.checkDebt}>
            {t("apartmentDetail.retry")}
          </button>
        </div>
      </Modal>
   );
  }
  if (debtGate.debt !== null && debtGate.debt > 0.005) {
    return (
      <Modal title={t("apartmentDetail.transferOwnership")} onClose={onClose}>
        <p className="form-error">
          {t.rich("apartmentDetail.debtBlockTransfer", {
            amount: fmt.money(debtGate.debt),
            strong: (chunks) => <strong>{chunks}</strong>,
          })}
        </p>
        <div className="form-actions">
          <button type="button" className="panel-btn panel-btn-primary" onClick={onClose}>
            {tc("close")}
          </button>
        </div>
      </Modal>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!owner || !accessToken) return;
    setSaving(true);
    setError(null);
    try {
      // Göndərmə anında təkrar yoxla — modal açıldıqdan sonra yaranmış borcu da tutur.
      const debt = await debtGate.checkDebt();
      if (debt === null) {
        setError(t("apartmentDetail.debtCheckAborted"));
        return;
      }
      if (debt > 0.005) {
        setError(t("apartmentDetail.transferBlocked", { amount: fmt.money(debt) }));
        return;
      }
      await transferApartmentOwnership(accessToken, apartmentId, {
        newOwnerId: owner.id,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("apartmentDetail.transferOwnership")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <OwnerPicker selected={owner} onSelect={setOwner} label={t("apartmentDetail.newOwner")} />
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={!owner || saving}>
            {saving ? tc("saving") : t("apartmentDetail.transfer")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
