"use client";

import { useState } from "react";
import { useAuth } from "../../lib/auth/AuthContext";
import {
  CUSTOMER_TYPE_LABELS,
  CUSTOMER_TYPES_ORDERED,
  createCustomer,
  customerTypeFromOrdinal,
  updateCustomer,
  type CustomerResponse,
  type CustomerTypeKey,
} from "../../lib/api/customers";
import { Modal } from "../Modal";
import { errorMessage } from "../shared/errors";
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
    <Modal title={customer ? "Müştərini redaktə et" : "Yeni müştəri"} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="customer-name">Ad</label>
            <input id="customer-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="customer-type">Tip</label>
            <select
              id="customer-type"
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value as CustomerTypeKey)}
            >
              {CUSTOMER_TYPES_ORDERED.map((key) => (
                <option key={key} value={key}>
                  {CUSTOMER_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="customer-voen">VÖEN</label>
            <input id="customer-voen" value={voen} onChange={(e) => setVoen(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="customer-director">Rəhbər / təmsilçi</label>
            <input id="customer-director" value={director} onChange={(e) => setDirector(e.target.value)} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="customer-phone">Telefon</label>
            <input id="customer-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="customer-email">E-poçt</label>
            <input
              id="customer-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="customer-address">Ünvan</label>
          <input id="customer-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="customer-note">Qeyd</label>
          <textarea id="customer-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={customer ? "Saxla" : "Yarat"} />
      </form>
    </Modal>
  );
}
