"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import {
  VENDOR_TYPES_ORDERED,
  createVendor,
  updateVendor,
  vendorTypeFromOrdinal,
  type VendorResponse,
  type VendorTypeKey,
} from "../../lib/api/vendors";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { FormActions } from "../shared/ui/FormActions";

/** Tədarükçünün yaradılması/redaktəsi — siyahı və detaldan çağırılır. */
export function VendorFormModal({
  vendor,
  onClose,
  onSaved,
}: {
  /** null → yeni tədarükçü, əks halda redaktə. */
  vendor: VendorResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.vendors");
  const errorMessage = useErrorMessages();
  const [name, setName] = useState(vendor?.name ?? "");
  const [vendorType, setVendorType] = useState<VendorTypeKey>(
    vendor ? vendorTypeFromOrdinal(vendor.vendorType) : "LegalEntity",
  );
  const [voen, setVoen] = useState(vendor?.voen ?? "");
  const [director, setDirector] = useState(vendor?.director ?? "");
  const [email, setEmail] = useState(vendor?.email ?? "");
  const [phone, setPhone] = useState(vendor?.phone ?? "");
  const [address, setAddress] = useState(vendor?.address ?? "");
  const [note, setNote] = useState(vendor?.note ?? "");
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
        vendorType,
        voen: voen || null,
        director: director || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        note: note || null,
      };

      if (vendor) {
        await updateVendor(accessToken, vendor.id, request);
      } else {
        await createVendor(accessToken, request);
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={vendor ? t("form.editTitle") : t("form.createTitle")} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="vendor-name">{t("form.name")}</label>
            <input id="vendor-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="vendor-type">{t("form.type")}</label>
            <select
              id="vendor-type"
              value={vendorType}
              onChange={(e) => setVendorType(e.target.value as VendorTypeKey)}
            >
              {VENDOR_TYPES_ORDERED.map((key) => (
                <option key={key} value={key}>
                  {t(`type.${key}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="vendor-voen">{t("form.voen")}</label>
            <input id="vendor-voen" value={voen} onChange={(e) => setVoen(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="vendor-director">{t("form.director")}</label>
            <input id="vendor-director" value={director} onChange={(e) => setDirector(e.target.value)} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="vendor-phone">{t("form.phone")}</label>
            <input id="vendor-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="vendor-email">{t("form.email")}</label>
            <input
              id="vendor-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="vendor-address">{t("form.address")}</label>
          <input id="vendor-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="vendor-note">{t("form.note")}</label>
          <textarea id="vendor-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <FormActions
          onCancel={onClose}
          saving={saving}
          submitLabel={vendor ? t("form.save") : t("form.create")}
        />
      </form>
    </Modal>
  );
}
