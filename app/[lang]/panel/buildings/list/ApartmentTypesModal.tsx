"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  createApartmentType,
  listApartmentTypes,
  type ApartmentType,
  type Building,
} from "../../../lib/api/buildings";
import { Modal } from "../../Modal";
import { useErrorMessages } from "../../shared/errors";
import { FormActions } from "../../shared/ui/FormActions";

export function ApartmentTypesModal({ building, onClose }: { building: Building; onClose: () => void }) {
  const auth = useAuth();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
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
    <Modal title={t("apartmentTypes.title", { building: building.name })} onClose={onClose}>
      {error && <p className="form-error">{error}</p>}
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("roomCount")}</th>
              <th>{t("areaSqm")}</th>
            </tr>
          </thead>
          <tbody>
            {!types && (
              <tr>
                <td colSpan={2}>{tc("loading")}</td>
              </tr>
            )}
            {types?.length === 0 && (
              <tr>
                <td colSpan={2}>{t("apartmentTypes.empty")}</td>
              </tr>
            )}
            {types?.map((type) => (
              <tr key={type.id}>
                <td>{type.roomCount}</td>
                <td>{type.areaSquareMeters}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="type-rooms">{t("roomCount")}</label>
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
            <label htmlFor="type-area">{t("areaSqm")}</label>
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
        <FormActions onCancel={onClose} saving={saving} submitLabel={t("apartmentTypes.add")} />
      </form>
    </Modal>
  );
}
