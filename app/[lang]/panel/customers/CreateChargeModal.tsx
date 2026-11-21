"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { searchCustomers, type CustomerListResult } from "../../lib/api/customers";
import { createCustomerCharge } from "../../lib/api/customerCharges";
import { dateOnlyToUtcIso } from "../../lib/api/payments";
import { Modal } from "../Modal";
import { SearchableSelect } from "../SearchableSelect";
import { DateInput } from "../../components/DateInput";
import { useErrorMessages } from "../shared/errors";
import { FormActions } from "../shared/ui/FormActions";

/** Müştəriyə əl ilə borc yazma modalı. */
export function CreateChargeModal({
  customerId: fixedCustomerId,
  onClose,
  onSaved,
}: {
  /** Verilərsə müştəri seçimi göstərilmir (müştərinin öz səhifəsindən açılanda). */
  customerId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.customers");
  const errorMessage = useErrorMessages();
  const [customers, setCustomers] = useState<CustomerListResult[] | null>(null);
  const [pickedCustomerId, setPickedCustomerId] = useState("");
  const customerId = fixedCustomerId ?? pickedCustomerId;
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (auth.status !== "authenticated" || fixedCustomerId) return;
    searchCustomers(auth.accessToken, { pageSize: 200 })
      .then((res) => setCustomers(res.customers.filter((c) => c.isActive)))
      .catch((err) => setError(errorMessage(err)));
  }, [auth, fixedCustomerId, errorMessage]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId) {
      setError(t("chargeModal.selectRequired"));
      return;
    }
    const value = Number(amount);
    if (Number.isNaN(value) || value <= 0) {
      setError(t("chargeModal.positiveAmount"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createCustomerCharge(accessToken, {
        customerId,
        description,
        amount: value,
        dueDate: dueDate ? dateOnlyToUtcIso(dueDate) : null,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("chargeModal.title")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        {!fixedCustomerId && (
          <div className="form-field">
            <label>{t("chargeModal.customer")}</label>
            {customers === null ? (
              <p className="panel-page-lead">{t("chargeModal.loadingCustomers")}</p>
            ) : customers.length === 0 ? (
              <p className="panel-page-lead">{t("chargeModal.noActiveCustomers")}</p>
            ) : (
              <SearchableSelect
                options={customers.map((c) => ({ value: c.id, label: c.name, sublabel: c.voen ?? undefined }))}
                value={pickedCustomerId}
                onChange={setPickedCustomerId}
                placeholder={t("chargeModal.customerPlaceholder")}
              />
            )}
          </div>
        )}
        <div className="form-field">
          <label htmlFor="cc-description">{t("chargeModal.description")}</label>
          <input
            id="cc-description"
            required
            placeholder={t("chargeModal.descriptionPlaceholder")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="cc-amount">{t("chargeModal.amountLabel")}</label>
            <input
              id="cc-amount"
              type="number"
              min={0.01}
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="cc-due">{t("chargeModal.dueDate")}</label>
            <DateInput id="cc-due" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
        <FormActions
          onCancel={onClose}
          saving={saving}
          disabled={!fixedCustomerId && !customers?.length}
          submitLabel={t("chargeModal.submit")}
        />
      </form>
    </Modal>
  );
}
