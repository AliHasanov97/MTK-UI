"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { createVendorPayment, type VendorChargeResponse } from "../../lib/api/vendorCharges";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";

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
  const t = useTranslations("panel.vendors");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
  const [amount, setAmount] = useState(String(charge.outstandingAmount));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (Number.isNaN(value) || value <= 0) {
      setError(t("payModal.positiveAmount"));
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
    <Modal title={t("payModal.title")} onClose={onClose}>
      <p className="panel-page-lead">
        {charge.description} · {t("payModal.remaining")}{" "}
        <strong>{fmt.money(charge.outstandingAmount)}</strong>
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="vpay-amount">{t("payModal.amountLabel")}</label>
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
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? t("payModal.submitting") : t("payModal.submit")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
