"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { terminateContract, type ContractResponse } from "../../../lib/api/contracts";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { useErrorMessages } from "../../shared/errors";

export function TerminateModal({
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
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const [terminatedOn, setTerminatedOn] = useState(() => new Date().toISOString().slice(0, 10));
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
      await terminateContract(accessToken, contract.id, terminatedOn, note || null);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("terminate.title")} onClose={onClose}>
      <p className="panel-page-lead">{t("terminate.lead")}</p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="terminate-date">{t("terminate.date")}</label>
          <DateInput
            id="terminate-date"
            required
            value={terminatedOn}
            onChange={(e) => setTerminatedOn(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="terminate-note">{t("terminate.reason")}</label>
          <textarea id="terminate-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-danger" disabled={saving}>
            {saving ? t("terminate.submitting") : t("terminate.submit")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
