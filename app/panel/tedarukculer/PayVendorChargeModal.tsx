"use client";

import { useState } from "react";
import { useAuth } from "../../lib/auth/AuthContext";
import { createVendorPayment, type VendorChargeResponse } from "../../lib/api/vendorCharges";
import { Modal } from "../Modal";
import { errorMessage } from "../shared/errors";

/** Tək borc üzrə tədarükçüyə ödəniş modalı. */
export function PayVendorChargeModal({
  charge,
  onClose,
  onSaved,
}: {
  charge: VendorChargeResponse;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const [amount, setAmount] = useState(String(charge.outstandingAmount));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (Number.isNaN(value) || value <= 0) {
      setError("Ödəniş məbləği müsbət olmalıdır.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createVendorPayment(accessToken, {
        vendorId: charge.vendorId,
        amount: value,
        paymentMethod: "Cash",
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Tədarükçüyə ödəniş" onClose={onClose}>
      <p className="panel-page-lead">
        {charge.description} · qalıq borc{" "}
        <strong>{charge.outstandingAmount.toFixed(2)} ₼</strong>
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="vpay-amount">Məbləğ (₼)</label>
          <input
            id="vpay-amount"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            Ləğv et
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? "Ödənilir…" : "Ödə"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
