"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "../../../../lib/auth/AuthContext";
import { useCanDoEverything, useMyOwnerId } from "../../../../lib/auth/roles";
import {
  GARAGE_TYPE_LABELS,
  assignOwnerToGarage,
  deleteGarage,
  getGarageById,
  removeOwnerFromGarage,
  updateGarage,
  type Garage,
  type GarageTypeKey,
} from "../../../../lib/api/garages";
import { getPropertyBalance } from "../../../../lib/api/payments";
import type { OwnerListItem } from "../../../../lib/api/owners";
import { Modal } from "../../../Modal";
import { OwnerPicker } from "../../OwnerPicker";
import { useCreatedBy } from "../../auditHooks";
import {
  ChargesTable,
  PayButton,
  formatSigned,
  lastPaymentDate,
  usePropertyDebtGate,
  usePropertyFinance,
} from "../../../shared/finance";
import { useErrorMessages } from "../../../shared/errors";
import { usePanelFormat } from "../../../shared/format";
import { FormActions } from "../../../shared/ui/FormActions";
export function GarageDetailView({ garageId }: { garageId: string }) {
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ notFound: t("garageNotFound") });
  const auth = useAuth();
  const canManage = useCanDoEverything();
  const { ownerId: myOwnerId, loading: myOwnerLoading } = useMyOwnerId(canManage);
  const router = useRouter();
  const [garage, setGarage] = useState<Garage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const createdBy = useCreatedBy(auth.status === "authenticated" ? auth.accessToken : "", "Garage", garageId);

  // "Sahibi çıxar" təsdiq pəncərəsi açılanda əmlakın borcu API-dan çəkilir —
  // borc varsa təsdiq düyməsi bloklanır və səbəb göstərilir.
  const debtGate = usePropertyDebtGate(
    auth.status === "authenticated" ? auth.accessToken : undefined,
    garageId,
    showRemoveConfirm,
  );

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    getGarageById(auth.accessToken, garageId)
      .then((res) => {
        setGarage(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, garageId]);

  useEffect(() => {
    load();
  }, [load]);

  const { charges, payments, balance, reload: reloadFinance } = usePropertyFinance(
    auth.status === "authenticated" ? auth.accessToken : undefined,
    garage?.owner?.id,
    garageId,
  );

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!garage) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  async function handleRemoveOwner() {
    setWorking(true);
    setActionError(null);
    try {
      // Sahiblikdən çıxarmadan əvvəl: əmlakın borcu API-dan yoxlanır — borcu
      // olan qarajın sahibi çıxarıla bilməz.
      const balance = await getPropertyBalance(accessToken, garageId);
      const debt = Math.max(0, -balance.currentBalance);
      if (debt > 0.005) {
        setActionError(t("garageDetail.debtBlockRemove", { amount: fmt.money(debt) }));
        return;
      }
      await removeOwnerFromGarage(accessToken, garageId);
      setShowRemoveConfirm(false);
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setWorking(false);
    }
  }

  async function handleDelete() {
    setWorking(true);
    setActionError(null);
    try {
      await deleteGarage(accessToken, garageId);
      router.push("/panel/buildings/garages");
    } catch (err) {
      setActionError(errorMessage(err));
      setWorking(false);
    }
  }

  // Komandant/admin hər qaraja baxa bilər. Sakin isə yalnız ÖZ qarajına —
  // başqasının id-sini URL-ə yazıb girməyə çalışsa, burada bloklanır.
  if (!canManage) {
    if (myOwnerLoading) {
      return <p className="panel-page-lead">{tc("loading")}</p>;
    }
    if (!garage.owner || garage.owner.id !== myOwnerId) {
      return (
        <div className="panel-denied">
          <h2>{t("denied")}</h2>
          <p>{t("garageNotYours")}</p>
        </div>
      );
    }
  }

  const garageTypeLabel = (value: string) =>
    t.has(`garageType.${value}`) ? t(`garageType.${value}`) : value;

  return (
    <div className="owner-dashboard">
      <Link className="owner-back-link" href={canManage ? "/panel/buildings" : "/panel/profile"}>
        ← {canManage ? t("backToApartments") : t("backToProfile")}
      </Link>

      <div className="owner-hero">
        <div className="owner-hero-top">
          <div className="owner-avatar">▭</div>
          <div className="owner-hero-body">
            <h2>{t("garageDetail.title", { number: garage.garageNumber })}</h2>
            <div className="owner-hero-meta">
              <span>{garageTypeLabel(garage.type)}</span>
              {garage.description && <span>{garage.description}</span>}
              {createdBy && <span>{t("createdBy", { name: createdBy })}</span>}
            </div>
          </div>
          {canManage && (
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="panel-btn panel-btn-sm" onClick={() => setShowEdit(true)}>
                {tc("edit")}
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm panel-btn-danger"
                onClick={() => setShowDeleteConfirm(true)}
              >
                {tc("delete")}
              </button>
            </div>
          )}
        </div>
        <div className="owner-hero-stats">
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("balance")}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <strong className={balance < 0 ? "owner-balance-tag-debt" : balance > 0 ? "owner-balance-tag-credit" : ""}>
                {formatSigned(balance)}
              </strong>
              {garage.owner && (
                <PayButton
                  ownerId={garage.owner.id}
                  propertyId={garage.id}
                  propertyType="Garage"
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
        {actionError && <p className="form-error">{actionError}</p>}
        {garage.owner ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <Link className="owner-link" href={`/panel/buildings/owners/${garage.owner.id}`}>
              {garage.owner.name}
            </Link>
            {canManage && (
              <button
                type="button"
                className="panel-btn panel-btn-sm panel-btn-danger"
                onClick={() => setShowRemoveConfirm(true)}
              >
                {t("garageDetail.removeOwner")}
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <p className="panel-page-lead" style={{ margin: 0 }}>
              {t("garageDetail.noOwner")}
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

      <ChargesTable accessToken={accessToken} charges={charges} title={t("apartmentDetail.chargesAndPayments")} />

      {showEdit && (
        <EditGarageModal
          garage={garage}
          onClose={() => setShowEdit(false)}
          onSaved={() => {
            setShowEdit(false);
            load();
          }}
        />
      )}

      {showAssign && (
        <AssignOwnerModal
          garageId={garage.id}
          onClose={() => setShowAssign(false)}
          onSaved={() => {
            setShowAssign(false);
            load();
          }}
        />
      )}

      {showRemoveConfirm && (
        <Modal title={t("garageDetail.removeOwner")} onClose={() => setShowRemoveConfirm(false)}>
          <p className="panel-page-lead">
            {t.rich("garageDetail.confirmRemoveOwner", {
              name: garage.owner?.name ?? "",
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
          {debtGate.checking && <p className="panel-page-lead">{t("apartmentDetail.checkingDebt")}</p>}
          {debtGate.error && (
            <p className="form-error">{t("apartmentDetail.debtCheckFailed", { error: debtGate.error })}</p>
          )}
          {debtGate.debt !== null && debtGate.debt > 0.005 && (
            <p className="form-error">
              {t.rich("garageDetail.debtBlockRemoveRich", {
                amount: fmt.money(debtGate.debt),
                strong: (chunks) => <strong>{chunks}</strong>,
              })}
            </p>
          )}
          <div className="form-actions">
            <button type="button" className="panel-btn" onClick={() => setShowRemoveConfirm(false)}>
              {tc("cancel")}
            </button>
            <button
              type="button"
              className="panel-btn panel-btn-danger"
              onClick={handleRemoveOwner}
              disabled={working || debtGate.blocked}
            >
              {working ? t("garageDetail.removing") : t("garageDetail.remove")}
            </button>
          </div>
        </Modal>
      )}

      {showDeleteConfirm && (
        <Modal title={t("garageDetail.deleteTitle")} onClose={() => setShowDeleteConfirm(false)}>
          <p className="panel-page-lead">
            {t.rich("garageDetail.confirmDelete", {
              number: garage.garageNumber,
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
          <div className="form-actions">
            <button type="button" className="panel-btn" onClick={() => setShowDeleteConfirm(false)}>
              {tc("cancel")}
            </button>
            <button type="button" className="panel-btn panel-btn-danger" onClick={handleDelete} disabled={working}>
              {working ? t("garageDetail.deleting") : tc("delete")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function EditGarageModal({
  garage,
  onClose,
  onSaved,
}: {
  garage: Garage;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const [type, setType] = useState<GarageTypeKey>((garage.type as GarageTypeKey) ?? "OpenParking");
  const [description, setDescription] = useState(garage.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;
  const garageTypeLabel = (value: string) =>
    t.has(`garageType.${value}`) ? t(`garageType.${value}`) : value;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateGarage(accessToken, garage.id, { type, description: description || null });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("garageDetail.editTitle", { garage: t("garageDetail.title", { number: garage.garageNumber }) })} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="edit-garage-type">{tc("type")}</label>
          <select id="edit-garage-type" value={type} onChange={(e) => setType(e.target.value as GarageTypeKey)}>
            {(Object.keys(GARAGE_TYPE_LABELS) as GarageTypeKey[]).map((key) => (
              <option key={key} value={key}>
                {garageTypeLabel(key)}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="edit-garage-description">{tc("notes")}</label>
          <input
            id="edit-garage-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={tc("save")} />
      </form>
    </Modal>
  );
}

function AssignOwnerModal({
  garageId,
  onClose,
  onSaved,
}: {
  garageId: string;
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
      await assignOwnerToGarage(accessToken, garageId, owner.id);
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
