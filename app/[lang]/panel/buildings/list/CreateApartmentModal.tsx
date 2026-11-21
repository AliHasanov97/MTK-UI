"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  createApartment,
  listApartmentTypes,
  type ApartmentType,
  type Building,
} from "../../../lib/api/buildings";
import { Modal } from "../../Modal";
import { useErrorMessages } from "../../shared/errors";
import { FormActions } from "../../shared/ui/FormActions";

export function CreateApartmentModal({
  building,
  onClose,
  onSaved,
}: {
  building: Building;
  onClose: () => void;
  /** Called once the apartment is created (the modal stays open on its success message). */
  onSaved?: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const [apartmentNumber, setApartmentNumber] = useState("");
  const [floor, setFloor] = useState("1");
  const [types, setTypes] = useState<ApartmentType[] | null>(null);
  const [apartmentTypeId, setApartmentTypeId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const accessToken = auth.status === "authenticated" ? auth.accessToken : "";

  useEffect(() => {
    if (!accessToken) return;
    listApartmentTypes(accessToken, building.id)
      .then(setTypes)
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, building.id]);

  if (auth.status !== "authenticated") return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createApartment(accessToken, {
        buildingId: building.id,
        apartmentNumber,
        floor: Number(floor),
        apartmentTypeId,
      });
      setDone(true);
      onSaved?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("apartmentForm.title", { building: building.name })} onClose={onClose}>
      {done ? (
        <div>
          <p className="panel-page-lead">{t("apartmentForm.created")}</p>
          <div className="form-actions">
            <button type="button" className="panel-btn panel-btn-primary" onClick={onClose}>
              {tc("close")}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {error && <p className="form-error">{error}</p>}
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="apartment-number">{t("apartmentForm.numberLabel")}</label>
              <input
                id="apartment-number"
                required
                value={apartmentNumber}
                onChange={(e) => setApartmentNumber(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="apartment-floor">{t("floor")}</label>
              <input
                id="apartment-floor"
                type="number"
                min={1}
                required
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
              />
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="apartment-type">{t("apartmentForm.typeLabel")}</label>
            <select
              id="apartment-type"
              required
              value={apartmentTypeId}
              onChange={(e) => setApartmentTypeId(e.target.value)}
              disabled={!types || types.length === 0}
            >
              <option value="">
                {types && types.length === 0
                  ? t("apartmentForm.noTypesInBuilding")
                  : t("apartmentForm.selectPlaceholder")}
              </option>
              {types?.map((type) => (
                <option key={type.id} value={type.id}>
                  {t("apartmentForm.typeOption", { rooms: type.roomCount, area: type.areaSquareMeters })}
                </option>
              ))}
            </select>
            {types && types.length === 0 && (
              <p className="panel-page-lead">{t("apartmentForm.addTypeFirst")}</p>
            )}
          </div>
          <FormActions onCancel={onClose} saving={saving} disabled={!apartmentTypeId} submitLabel={tc("create")} />
        </form>
      )}
    </Modal>
  );
}
