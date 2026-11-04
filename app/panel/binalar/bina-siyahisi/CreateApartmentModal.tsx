"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  createApartment,
  listApartmentTypes,
  type ApartmentType,
  type Building,
} from "../../../lib/api/buildings";
import { Modal } from "../../Modal";
import { FormActions } from "../../shared/ui/FormActions";
import { errorMessage } from "./binaSiyahisiHelpers";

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
    <Modal title={`${building.name} — yeni mənzil`} onClose={onClose}>
      {done ? (
        <div>
          <p className="panel-page-lead">Mənzil uğurla yaradıldı.</p>
          <div className="form-actions">
            <button type="button" className="panel-btn panel-btn-primary" onClick={onClose}>
              Bağla
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {error && <p className="form-error">{error}</p>}
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="apartment-number">Mənzil nömrəsi</label>
              <input
                id="apartment-number"
                required
                value={apartmentNumber}
                onChange={(e) => setApartmentNumber(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="apartment-floor">Mərtəbə</label>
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
            <label htmlFor="apartment-type">Mənzil tipi</label>
            <select
              id="apartment-type"
              required
              value={apartmentTypeId}
              onChange={(e) => setApartmentTypeId(e.target.value)}
              disabled={!types || types.length === 0}
            >
              <option value="">{types && types.length === 0 ? "Bu binada tip yoxdur" : "Seçin…"}</option>
              {types?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.roomCount} otaq — {t.areaSquareMeters} m²
                </option>
              ))}
            </select>
            {types && types.length === 0 && (
              <p className="panel-page-lead">Əvvəlcə “Mənzil tipləri” bölməsindən tip əlavə edin.</p>
            )}
          </div>
          <FormActions onCancel={onClose} saving={saving} disabled={!apartmentTypeId} submitLabel="Yarat" />
        </form>
      )}
    </Modal>
  );
}
