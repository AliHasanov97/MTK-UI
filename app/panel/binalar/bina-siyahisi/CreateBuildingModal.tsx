"use client";

import { useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { createBuilding } from "../../../lib/api/buildings";
import { Modal } from "../../Modal";
import { FormActions } from "../../shared/ui/FormActions";
import { errorMessage } from "./binaSiyahisiHelpers";

export function CreateBuildingModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const auth = useAuth();
  const [name, setName] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createBuilding(accessToken, {
        name,
        street,
        city,
        district: district || null,
        description: description || null,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Yeni bina" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="building-name">Ad</label>
          <input id="building-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="building-street">Küçə</label>
            <input id="building-street" required value={street} onChange={(e) => setStreet(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="building-city">Şəhər</label>
            <input id="building-city" required value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="building-district">Rayon</label>
          <input id="building-district" value={district} onChange={(e) => setDistrict(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="building-description">Qeyd</label>
          <input id="building-description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel="Yarat" />
      </form>
    </Modal>
  );
}
