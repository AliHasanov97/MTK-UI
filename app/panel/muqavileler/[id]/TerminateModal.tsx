"use client";

import { useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { terminateContract, type ContractResponse } from "../../../lib/api/contracts";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { errorMessage } from "../../shared/errors";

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
    <Modal title="Müqaviləni ləğv et" onClose={onClose}>
      <p className="panel-page-lead">
        Ləğv edilən müqavilədən artıq borc yaranmır və bitmə tarixi aşağıdakı tarixlə əvəz olunur.
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="terminate-date">Ləğv tarixi</label>
          <DateInput
            id="terminate-date"
            required
            value={terminatedOn}
            onChange={(e) => setTerminatedOn(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="terminate-note">Səbəb / qeyd</label>
          <textarea id="terminate-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            İmtina
          </button>
          <button type="submit" className="panel-btn panel-btn-danger" disabled={saving}>
            {saving ? "Göndərilir…" : "Ləğv et"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
