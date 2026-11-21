"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useCanPay } from "../../../lib/auth/roles";
import { createPayment, type PropertyTypeKey } from "../../../lib/api/payments";
import { uploadFileAttachment } from "../../../lib/api/fileAttachments";
import { Modal } from "../../Modal";
import { useAccessToken } from "../hooks/useAccessToken";
import { useErrorMessages } from "../errors";
import { usePanelFormat } from "../format";
import { FormActions } from "../ui/FormActions";

/** Self-contained: renders the trigger button and owns its own payment-form modal. */
export function PayButton({
  ownerId,
  propertyId,
  propertyType,
  balance,
  onPaid,
  label,
  alwaysEnabled = false,
}: {
  ownerId: string;
  propertyId?: string;
  propertyType?: PropertyTypeKey;
  balance: number;
  onPaid: () => void;
  label?: string;
  /** Sahib səviyyəli (əmlaksız) ödəniş: borc olmasa da avans kimi qeyd oluna bilər. */
  alwaysEnabled?: boolean;
}) {
  const t = useTranslations("panel.sharedFinance");
  const authToken = useAccessToken();
  const canPay = useCanPay();
  const [open, setOpen] = useState(false);

  if (!canPay) return null;

  return (
    <>
      <button
        type="button"
        className="panel-btn panel-btn-sm"
        disabled={!alwaysEnabled && balance >= -0.005}
        onClick={() => setOpen(true)}
      >
        {label ?? t("pay.button")}
      </button>
      {open && !!authToken && (
        <PayModal
          accessToken={authToken}
          ownerId={ownerId}
          propertyId={propertyId}
          propertyType={propertyType}
          suggestedAmount={balance < 0 ? Math.abs(balance) : 0}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            onPaid();
          }}
        />
      )}
    </>
  );
}

/**
 * The payment-entry form itself, usable both inside PayModal (a quick action from
 * a balance row) and embedded directly on the "Ödənişlərin daxil edilməsi" page.
 */
export function PaymentForm({
  accessToken,
  ownerId,
  propertyId,
  propertyType,
  suggestedAmount = 0,
  onSaved,
  onCancel,
}: {
  accessToken: string;
  ownerId: string;
  propertyId?: string | null;
  propertyType?: PropertyTypeKey | null;
  suggestedAmount?: number;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const [amount, setAmount] = useState(suggestedAmount > 0 ? String(suggestedAmount.toFixed(2)) : "");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Əmlaka hədəflənmiş ödəniş yalnız həmin əmlakın qalıq borcunu ödəyə bilər —
  // artıq (avans) yalnız sahib səviyyəli (əmlaksız) ödənişdə yaranır. Backend
  // də bu qaydanı təsdiqləyir (Payment.ExceedsPropertyDebt), burada isə UX üçün
  // eyni məhdudluq formada göstərilir.
  const targeted = Boolean(propertyId);
  const maxAmount = targeted ? Math.max(0, suggestedAmount) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError(t("pay.amountPositive"));
      return;
    }
    if (maxAmount !== null && numericAmount > maxAmount + 0.005) {
      setError(t("pay.exceedsDebt", { amount: fmt.money(maxAmount) }));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const paymentId = await createPayment(accessToken, {
        ownerId,
        amount: numericAmount,
        paymentMethod: "Cash",
        notes: notes || null,
        apartmentId: propertyType === "Apartment" ? (propertyId ?? null) : null,
        garageId: propertyType === "Garage" ? (propertyId ?? null) : null,
      });
      if (file) {
        // Attaching the receipt/invoice is best-effort — the payment itself is
        // already recorded, so a failed upload here shouldn't look like the
        // whole operation failed. The user can still attach it later from the
        // payment's own detail view.
        await uploadFileAttachment(accessToken, file, { paymentId }).catch(() => {});
      }
      setAmount("");
      setNotes("");
      setFile(null);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <p className="form-error">{error}</p>}
      <div className="form-field">
        <label htmlFor="pay-amount">
          {t("pay.amountLabel")}
          {maxAmount !== null && t("pay.amountWithDebt", { amount: fmt.money(maxAmount) })}
        </label>
        <input
          id="pay-amount"
          type="number"
          min={0.01}
          step="0.01"
          required
          max={maxAmount ?? undefined}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="form-field">
        <label htmlFor="pay-notes">{t("pay.notes")}</label>
        <input id="pay-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <div className="form-field">
        <label htmlFor="pay-file">{t("pay.receiptOptional")}</label>
        <input
          id="pay-file"
          type="file"
          accept="application/pdf,image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <FormActions onCancel={onCancel} saving={saving} submitLabel={t("pay.submit")} />
    </form>
  );
}

function PayModal({
  accessToken,
  ownerId,
  propertyId,
  propertyType,
  suggestedAmount,
  onClose,
  onSaved,
}: {
  accessToken: string;
  ownerId: string;
  propertyId?: string;
  propertyType?: PropertyTypeKey;
  suggestedAmount: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.sharedFinance");
  return (
    <Modal title={t("pay.modalTitle")} onClose={onClose}>
      <PaymentForm
        accessToken={accessToken}
        ownerId={ownerId}
        propertyId={propertyId}
        propertyType={propertyType}
        suggestedAmount={suggestedAmount}
        onSaved={onSaved}
        onCancel={onClose}
      />
    </Modal>
  );
}
