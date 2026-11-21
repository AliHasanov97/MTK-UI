"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { updateContract, type ContractResponse } from "../../../lib/api/contracts";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { useErrorMessages } from "../../shared/errors";
import { FormActions } from "../../shared/ui/FormActions";

const dateOnly = (iso: string) => iso.slice(0, 10);

export function DatesModal({
  contract,
  onClose,
  onSaved,
}: {
  contract: ContractResponse;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.contracts");
  const errorMessage = useErrorMessages();
  const [startDate, setStartDate] = useState(dateOnly(contract.startDate));
  const [endDate, setEndDate] = useState(dateOnly(contract.endDate));
  const [note, setNote] = useState(contract.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateContract(accessToken, contract.id, { startDate, endDate, note: note || null });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("dates.title")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="contract-start-edit">{t("dates.startDate")}</label>
            <DateInput
              id="contract-start-edit"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="contract-end-edit">{t("dates.endDate")}</label>
            <DateInput
              id="contract-end-edit"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="contract-note-edit">{t("dates.note")}</label>
          <textarea id="contract-note-edit" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={t("dates.save")} />
      </form>
    </Modal>
  );
}
