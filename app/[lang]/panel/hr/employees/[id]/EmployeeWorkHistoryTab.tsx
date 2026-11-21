"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { addWorkHistory, deleteWorkHistory, getWorkHistories, type WorkHistory } from "../../../../lib/api/hr";
import { Modal } from "../../../Modal";
import { DateInput } from "../../../../components/DateInput";
import { useConfirm } from "../../../../components/ConfirmDialog";
import { FormActions } from "../../../shared/ui/FormActions";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";
import { useEmployeeDetailFormat } from "./employeeDetailFormat";

export function WorkHistoryTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.workHistory");
  const tc = useTranslations("panel.common");
  const th = useTranslations("panel.hr.common");
  const fmt = usePanelFormat();
  const { experienceText } = useEmployeeDetailFormat();
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [items, setItems] = useState<WorkHistory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    getWorkHistories(accessToken, employeeId)
      .then((res) => {
        // ən yeni iş yeri yuxarıda
        setItems([...res].sort((a, b) => b.startDate.localeCompare(a.startDate)));
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, reloadKey, errorMessage]);

  async function handleDelete(item: WorkHistory) {
    if (
      !(await confirm({
        message: t("deleteConfirm", { name: item.companyName }),
        tone: "danger",
        title: th("confirmDeleteTitle"),
        confirmLabel: tc("delete"),
        cancelLabel: tc("cancel"),
      }))
    )
      return;
    try {
      await deleteWorkHistory(accessToken, item.id);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section className="hr-section">
      <h3 className="hr-section-title">
        {t("title")}
        <button type="button" className="panel-btn panel-btn-sm panel-btn-primary hr-section-edit" onClick={() => setShowAdd(true)}>
          {t("add")}
        </button>
      </h3>
      <p className="hr-note">{t("note")}</p>

      {error && <p className="form-error">{error}</p>}

      {!items ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : items.length === 0 ? (
        <div className="hr-empty">
          <strong>{t("emptyTitle")}</strong>
          <span>{t("emptyText")}</span>
        </div>
      ) : (
        <ol className="hr-timeline">
          {items.map((h) => (
            <li key={h.id} className="hr-tl-item">
              <span className="hr-tl-dot" />
              <div className="hr-tl-card">
                <div className="hr-tl-top">
                  <div>
                    <strong className="hr-tl-company">{h.companyName}</strong>
                    <span className="hr-tl-position">{h.position}</span>
                  </div>
                  <button
                    type="button"
                    className="panel-btn panel-btn-sm panel-btn-danger"
                    onClick={() => handleDelete(h)}
                  >
                    {tc("delete")}
                  </button>
                </div>
                <div className="hr-tl-meta">
                  <span className="panel-role-tag">
                    {fmt.date(h.startDate)} – {h.endDate ? fmt.date(h.endDate) : t("ongoing")}
                  </span>
                  <span className="hr-tl-duration">{experienceText(h.duration)}</span>
                </div>
                {h.notes && <p className="hr-tl-notes">{h.notes}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}

      {showAdd && (
        <AddWorkHistoryModal
          accessToken={accessToken}
          employeeId={employeeId}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            load();
          }}
        />
      )}
    </section>
  );
}

function AddWorkHistoryModal({
  accessToken,
  employeeId,
  onClose,
  onSaved,
}: {
  accessToken: string;
  employeeId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.hr.employees.workHistory");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [companyName, setCompanyName] = useState("");
  const [position, setPosition] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await addWorkHistory(accessToken, { employeeId, companyName, position, startDate, endDate, notes });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("modalTitle")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="wh-company">{t("company")}</label>
          <input id="wh-company" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="wh-position">{t("position")}</label>
          <input id="wh-position" required value={position} onChange={(e) => setPosition(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="wh-start">{t("startDate")}</label>
          <DateInput id="wh-start" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="wh-end">{t("endDate")}</label>
          <DateInput id="wh-end" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="wh-notes">{t("notes")}</label>
          <input id="wh-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} submitLabel={tc("add")} />
      </form>
    </Modal>
  );
}
