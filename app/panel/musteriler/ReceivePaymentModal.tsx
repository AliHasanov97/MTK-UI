"use client";

import { useState } from "react";
import { useAuth } from "../../lib/auth/AuthContext";
import { createCustomerPayment } from "../../lib/api/customerCharges";
import { PAYMENT_METHOD_LABELS, type PaymentMethodKey } from "../../lib/api/vendorCharges";
import { Modal } from "../Modal";
import { errorMessage } from "../shared/errors";
import { formatMoney } from "../shared/format";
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
      setError("Ödəniş məbləği müsbət olmalıdır.");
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
    <Modal title="Müştəridən ödəniş" onClose={onClose}>
      <p className="panel-page-lead">
        {customer.name} · qalıq borc <strong>{formatMoney(customer.outstanding)}</strong>
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="rp-amount">Məbləğ (₼)</label>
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
            <label htmlFor="rp-method">Ödəniş üsulu</label>
            <select id="rp-method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethodKey)}>
              {(["Cash", "BankTransfer"] as const).map((key) => (
                <option key={key} value={key}>
                  {PAYMENT_METHOD_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="rp-notes">Qeyd</label>
          <input id="rp-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <p className="panel-page-lead" style={{ margin: "0 0 14px" }}>
          Ödəniş ən köhnə borcdan başlayaraq bağlanır, artıq hissə avans kimi qalır.
        </p>
        <FormActions onCancel={onClose} saving={saving} submitLabel="Qəbul et" />
      </form>
    </Modal>
  );
}
