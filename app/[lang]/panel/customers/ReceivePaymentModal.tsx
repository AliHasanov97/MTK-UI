"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { createCustomerPayment } from "../../lib/api/customerCharges";
import { type PaymentMethodKey } from "../../lib/api/vendorCharges";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { FormActions } from "../shared/ui/FormActions";

/** Müştəridən ödəniş qəbulu modalı. */
export function ReceivePaymentModal({
  customer,
  onClose,
  onSaved,
}: {
  customer: { id: string; name: string; outstanding: number };
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.customers");
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
  const [amount, setAmount] = useState(customer.outstanding > 0 ? String(customer.outstanding) : "");
  const [method, setMethod] = useState<PaymentMethodKey>("Cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (Number.isNaN(value) || value <= 0) {
      setError(t("receiveModal.positiveAmount"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createCustomerPayment(accessToken, {
        customerId: customer.id,
        amount: value,
        paymentMethod: method,
        notes: notes || null,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("receiveModal.title")} onClose={onClose}>
      <p className="panel-page-lead">
        {customer.name} · {t("receiveModal.remaining")}{" "}
        <strong>{fmt.money(customer.outstanding)}</strong>
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="rp-amount">{t("receiveModal.amountLabel")}</label>
            <input
              id="rp-amount"
              type="number"
              min={0.01}
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="rp-method">{t("receiveModal.method")}</label>
            <select id="rp-method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethodKey)}>
              {(["Cash", "BankTransfer"] as const).map((key) => (
                <option key={key} value={key}>
                  {t(`receiveModal.methods.${key}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="rp-notes">{t("receiveModal.notes")}</label>
          <input id="rp-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <p className="panel-page-lead" style={{ margin: "0 0 14px" }}>
          {t("receiveModal.hint")}
        </p>
        <FormActions onCancel={onClose} saving={saving} submitLabel={t("receiveModal.submit")} />
      </form>
    </Modal>
  );
}
