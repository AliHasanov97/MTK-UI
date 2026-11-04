"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  createApartmentType,
  listApartmentTypes,
  type ApartmentType,
  type Building,
} from "../../../lib/api/buildings";
import { Modal } from "../../Modal";
import { FormActions } from "../../shared/ui/FormActions";
import { errorMessage } from "./binaSiyahisiHelpers";

export function ApartmentTypesModal({ building, onClose }: { building: Building; onClose: () => void }) {
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : "";
  const [types, setTypes] = useState<ApartmentType[] | null>(null);
  const [roomCount, setRoomCount] = useState("1");
  const [areaSquareMeters, setAreaSquareMeters] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!accessToken) return;
    listApartmentTypes(accessToken, building.id)
      .then(setTypes)
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, building.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createApartmentType(accessToken, building.id, {
        roomCount: Number(roomCount),
        areaSquareMeters: Number(areaSquareMeters),
      });
      setRoomCount("1");
      setAreaSquareMeters("");
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`${building.name} — mənzil tipləri`} onClose={onClose}>
      {error && <p className="form-error">{error}</p>}
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Otaq sayı</th>
              <th>Sahə (m²)</th>
            </tr>
          </thead>
          <tbody>
            {!types && (
              <tr>
                <td colSpan={2}>Yüklənir…</td>
              </tr>
            )}
            {types?.length === 0 && (
              <tr>
                <td colSpan={2}>Hələ heç bir tip əlavə edilməyib.</td>
              </tr>
            )}
            {types?.map((t) => (
              <tr key={t.id}>
                <td>{t.roomCount}</td>
                <td>{t.areaSquareMeters}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="type-rooms">Otaq sayı</label>
            <input
              id="type-rooms"
              type="number"
              min={1}
              required
              value={roomCount}
              onChange={(e) => setRoomCount(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="type-area">Sahə (m²)</label>
            <input
              id="type-area"
              type="number"
              min={1}
              step="0.1"
              required
              value={areaSquareMeters}
              onChange={(e) => setAreaSquareMeters(e.target.value)}
            />
          </div>
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel="Tip əlavə et" />
      </form>
    </Modal>
  );
}
