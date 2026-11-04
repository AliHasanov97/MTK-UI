"use client";

import { useEffect, useState } from "react";
import { GARAGE_TYPE_LABELS, type GarageTypeKey } from "../../lib/api/garages";
import { getOwnerById, type Owner, type OwnerListItem } from "../../lib/api/owners";
import { createCharge } from "../../lib/api/payments";
import { Modal } from "../Modal";
import { OwnerPicker } from "../binalar/OwnerPicker";
import { errorMessage } from "../shared/errors";

/** Sakinə əl ilə haqq yazma modalı (mənzil/qaraj seçimi ilə). */
export function AddChargeModal({
  accessToken,
  onClose,
  onSaved,
}: {
  accessToken: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [owner, setOwner] = useState<OwnerListItem | null>(null);
  const [ownerDetail, setOwnerDetail] = useState<Owner | null>(null);
  const [target, setTarget] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!owner) {
      Promise.resolve().then(() => setOwnerDetail(null));
      return;
    }
    Promise.resolve().then(() => setTarget(""));
    getOwnerById(accessToken, owner.id)
      .then(setOwnerDetail)
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, owner]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!owner || !target) {
      setError("Sahib və əmlak seçilməlidir.");
      return;
    }
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError("Məbləğ 0-dan böyük olmalıdır.");
      return;
    }
    const [kind, id] = target.split(":");
    setSaving(true);
    setError(null);
    try {
      await createCharge(accessToken, {
        ownerId: owner.id,
        apartmentId: kind === "apartment" ? id : null,
        garageId: kind === "garage" ? id : null,
        amount: numericAmount,
        description,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Yeni haqq əlavə et" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <OwnerPicker selected={owner} onSelect={setOwner} />
        {ownerDetail && (
          <div className="form-field">
            <label htmlFor="charge-target">Əmlak</label>
            <select id="charge-target" value={target} onChange={(e) => setTarget(e.target.value)} required>
              <option value="" disabled>
                Seçin…
              </option>
              {ownerDetail.apartments.map((a) => (
                <option key={a.id} value={`apartment:${a.id}`}>
                  Mənzil {a.apartmentNumber} — {a.building.name}
                </option>
              ))}
              {ownerDetail.garages.map((g) => (
                <option key={g.id} value={`garage:${g.id}`}>
                  Qaraj {g.garageNumber} ({GARAGE_TYPE_LABELS[g.type as GarageTypeKey] ?? g.type})
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="charge-amount">Məbləğ (₼)</label>
            <input
              id="charge-amount"
              type="number"
              min={0.01}
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="charge-description">Təsvir (məs. &quot;Zədə haqqı&quot;)</label>
            <input
              id="charge-description"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            Ləğv et
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={!owner || !target || saving}>
            {saving ? "Saxlanılır…" : "Əlavə et"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
