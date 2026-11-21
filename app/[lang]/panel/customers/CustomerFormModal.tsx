"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import {
  CUSTOMER_TYPES_ORDERED,
  createCustomer,
  customerTypeFromOrdinal,
  updateCustomer,
  type CustomerResponse,
  type CustomerTypeKey,
} from "../../lib/api/customers";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { FormActions } from "../shared/ui/FormActions";

/** Müştərinin yaradılması/redaktəsi — siyahı və detaldan çağırılır. */
export function CustomerFormModal({
  customer,
  onClose,
  onSaved,
}: {
  /** null → yeni müştəri, əks halda redaktə. */
  customer: CustomerResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.customers");
  const errorMessage = useErrorMessages();
  const [name, setName] = useState(customer?.name ?? "");
  const [customerType, setCustomerType] = useState<CustomerTypeKey>(
    customer ? customerTypeFromOrdinal(customer.customerType) : "LegalEntity",
  );
  const [voen, setVoen] = useState(customer?.voen ?? "");
  const [director, setDirector] = useState(customer?.director ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [note, setNote] = useState(customer?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const request = {
        name,
        customerType,
        voen: voen || null,
        director: director || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        note: note || null,
      };

      if (customer) {
        await updateCustomer(accessToken, customer.id, request);
      } else {
        await createCustomer(accessToken, request);
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={customer ? t("form.editTitle") : t("form.createTitle")} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="customer-name">{t("form.name")}</label>
            <input id="customer-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="customer-type">{t("form.type")}</label>
            <select
              id="customer-type"
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value as CustomerTypeKey)}
            >
              {CUSTOMER_TYPES_ORDERED.map((key) => (
                <option key={key} value={key}>
                  {t(`type.${key}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="customer-voen">{t("form.voen")}</label>
            <input id="customer-voen" value={voen} onChange={(e) => setVoen(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="customer-director">{t("form.director")}</label>
            <input id="customer-director" value={director} onChange={(e) => setDirector(e.target.value)} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="customer-phone">{t("form.phone")}</label>
            <input id="customer-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="customer-email">{t("form.email")}</label>
            <input
              id="customer-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="customer-address">{t("form.address")}</label>
          <input id="customer-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="customer-note">{t("form.note")}</label>
          <textarea id="customer-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <FormActions
          onCancel={onClose}
          saving={saving}
          submitLabel={customer ? t("form.save") : t("form.create")}
        />
      </form>
    </Modal>
  );
}
