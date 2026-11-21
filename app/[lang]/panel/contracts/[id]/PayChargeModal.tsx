"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { createVendorPayment, type VendorChargeResponse } from "../../../lib/api/vendorCharges";
import { createCustomerPayment } from "../../../lib/api/customerCharges";
import { Modal } from "../../Modal";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";

export function PayChargeModal({
  charge,
  customer,
  onClose,
  onSaved,
}: {
  charge: VendorChargeResponse;
  /** true → müştəridən ödəniş qəbulu (gəlir), false → tədarükçüyə ödəniş (xərc). */
  customer: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.contracts");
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
      setError(t("pay.positiveAmount"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (customer) {
        await createCustomerPayment(accessToken, {
          customerId: charge.vendorId,
          amount: value,
          paymentMethod: "Cash",
        });
      } else {
        await createVendorPayment(accessToken, {
          vendorId: charge.vendorId,
          amount: value,
          paymentMethod: "Cash",
        });
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={customer ? t("pay.customerTitle") : t("pay.vendorTitle")} onClose={onClose}>
      <p className="panel-page-lead">
        {charge.description} · {t("pay.remaining")} <strong>{fmt.money(charge.outstandingAmount)}</strong>
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="pay-amount">{t("pay.amountLabel")}</label>
          <input
            id="pay-amount"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <p className="panel-page-lead" style={{ margin: "0 0 14px" }}>
          {customer ? t("pay.incomeNote") : t("pay.expenseNote")}
        </p>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? t("pay.submitting") : t("pay.submit")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
