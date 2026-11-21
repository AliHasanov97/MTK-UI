"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  EDUCATION_LEVELS,
  addEducationHistory,
  deleteEducationHistory,
  getEducationHistories,
  type EducationHistory,
} from "../../../../lib/api/hr";
import { Modal } from "../../../Modal";
import { InstitutionPicker } from "../../Pickers";
import { DateInput } from "../../../../components/DateInput";
import { useConfirm } from "../../../../components/ConfirmDialog";
import { FormActions } from "../../../shared/ui/FormActions";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";

export function EducationTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.education");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const th = useTranslations("panel.hr.common");
  const fmt = usePanelFormat();
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [items, setItems] = useState<EducationHistory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    getEducationHistories(accessToken, employeeId)
      .then((res) => {
        // ən yeni təhsil yuxarıda
        setItems([...res].sort((a, b) => b.startDate.localeCompare(a.startDate)));
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, reloadKey, errorMessage]);

  async function handleDelete(item: EducationHistory) {
    const name = item.educationalInstitutionName ?? t("fallback");
    if (
      !(await confirm({
        message: t("deleteConfirm", { name }),
        tone: "danger",
        title: th("confirmDeleteTitle"),
        confirmLabel: tc("delete"),
        cancelLabel: tc("cancel"),
      }))
    )
      return;
    try {
      await deleteEducationHistory(accessToken, item.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const levelText = (value: number) =>
    te.has(`educationLevels.${value}`) ? te(`educationLevels.${value}`) : String(value);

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
                    <strong className="hr-tl-company">{h.educationalInstitutionName ?? "—"}</strong>
                    <span className="hr-tl-position">
                      {h.faculty}
                      {h.specialty ? ` · ${h.specialty}` : ""}
                    </span>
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
                  <span className="panel-role-tag">{levelText(h.educationLevel)}</span>
                  <span className="hr-tl-duration">
                    {fmt.date(h.startDate)} – {h.endDate ? fmt.date(h.endDate) : t("ongoing")}
                  </span>
                </div>
                {(h.diplomaNumber || h.registerNumber) && (
                  <div className="hr-tl-facts">
                    {h.diplomaNumber && (
                      <span>
                        <em>{t("diploma")}</em> {h.diplomaNumber}
                      </span>
                    )}
                    {h.registerNumber && (
                      <span>
                        <em>{t("registerNumber")}</em> {h.registerNumber}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {showAdd && (
        <AddEducationModal
          accessToken={accessToken}
          employeeId={employeeId}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </section>
  );
}

function AddEducationModal({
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
  const t = useTranslations("panel.hr.employees.education");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [institutionId, setInstitutionId] = useState("");
  const [level, setLevel] = useState(1);
  const [faculty, setFaculty] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [diplomaNumber, setDiplomaNumber] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!institutionId) {
      setError(t("institutionRequired"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await addEducationHistory(accessToken, {
        employeeId,
        educationalInstitutionId: institutionId,
        educationLevel: level,
        faculty,
        specialty,
        startDate,
        endDate,
        diplomaNumber,
        registerNumber,
      });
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
          <label>{t("institution")}</label>
          <InstitutionPicker value={institutionId} onChange={setInstitutionId} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-level">{t("level")}</label>
          <select id="edu-level" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
            {EDUCATION_LEVELS.map((o) => (
              <option key={o.value} value={o.value}>
                {te.has(`educationLevels.${o.value}`) ? te(`educationLevels.${o.value}`) : o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="edu-faculty">{t("faculty")}</label>
          <input id="edu-faculty" required value={faculty} onChange={(e) => setFaculty(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-specialty">{t("specialty")}</label>
          <input id="edu-specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-start">{t("startDate")}</label>
          <DateInput id="edu-start" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-end">{t("endDate")}</label>
          <DateInput id="edu-end" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-diploma">{t("diplomaNumber")}</label>
          <input id="edu-diploma" value={diplomaNumber} onChange={(e) => setDiplomaNumber(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-register">{t("registerNumberLabel")}</label>
          <input id="edu-register" value={registerNumber} onChange={(e) => setRegisterNumber(e.target.value)} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} submitLabel={tc("add")} />
      </form>
    </Modal>
  );
}
