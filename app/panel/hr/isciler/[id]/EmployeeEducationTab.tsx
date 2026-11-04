"use client";

import { useEffect, useState } from "react";
import {
  EDUCATION_LEVELS,
  addEducationHistory,
  deleteEducationHistory,
  getEducationHistories,
  optionLabel,
  type EducationHistory,
} from "../../../../lib/api/hr";
import { Modal } from "../../../Modal";
import { InstitutionPicker } from "../../Pickers";
import { DateInput } from "../../../../components/DateInput";
import { useConfirm } from "../../../../components/ConfirmDialog";
import { formatDate, hrErrorMessage } from "../../shared";
import { FormActions } from "../../../shared/ui/FormActions";

export function EducationTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const confirm = useConfirm();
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
      .catch((err) => setError(hrErrorMessage(err)));
  }, [accessToken, employeeId, reloadKey]);

  async function handleDelete(item: EducationHistory) {
    if (!(await confirm(`${item.educationalInstitutionName ?? "Təhsil"} qeydi silinsin?`))) return;
    try {
      await deleteEducationHistory(accessToken, item.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(hrErrorMessage(err));
    }
  }

  return (
    <section className="hr-section">
      <h3 className="hr-section-title">
        Təhsil
        <button type="button" className="panel-btn panel-btn-sm panel-btn-primary hr-section-edit" onClick={() => setShowAdd(true)}>
          + Təhsil əlavə et
        </button>
      </h3>
      <p className="hr-note">İşçinin bitirdiyi və ya davam etdirdiyi təhsil müəssisələri, diplom məlumatları.</p>

      {error && <p className="form-error">{error}</p>}

      {!items ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : items.length === 0 ? (
        <div className="hr-empty">
          <strong>Təhsil qeydi yoxdur</strong>
          <span>İşçinin təhsil müəssisəsini və diplom məlumatlarını əlavə edin.</span>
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
                    Sil
                  </button>
                </div>
                <div className="hr-tl-meta">
                  <span className="panel-role-tag">{optionLabel(EDUCATION_LEVELS, h.educationLevel)}</span>
                  <span className="hr-tl-duration">
                    {formatDate(h.startDate)} – {h.endDate ? formatDate(h.endDate) : "davam edir"}
                  </span>
                </div>
                {(h.diplomaNumber || h.registerNumber) && (
                  <div className="hr-tl-facts">
                    {h.diplomaNumber && (
                      <span>
                        <em>Diplom:</em> {h.diplomaNumber}
                      </span>
                    )}
                    {h.registerNumber && (
                      <span>
                        <em>Qeydiyyat №:</em> {h.registerNumber}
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
      setError("Təhsil ocağı seçilməlidir.");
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
      setError(hrErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Təhsil məlumatı" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label>Təhsil ocağı</label>
          <InstitutionPicker value={institutionId} onChange={setInstitutionId} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-level">Təhsil səviyyəsi</label>
          <select id="edu-level" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
            {EDUCATION_LEVELS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="edu-faculty">Fakültə</label>
          <input id="edu-faculty" required value={faculty} onChange={(e) => setFaculty(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-specialty">İxtisas</label>
          <input id="edu-specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-start">Başlanğıc</label>
          <DateInput id="edu-start" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-end">Bitmə</label>
          <DateInput id="edu-end" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-diploma">Diplomun seriya və nömrəsi</label>
          <input id="edu-diploma" value={diplomaNumber} onChange={(e) => setDiplomaNumber(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="edu-register">Qeydiyyat nömrəsi</label>
          <input id="edu-register" value={registerNumber} onChange={(e) => setRegisterNumber(e.target.value)} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} submitLabel="Əlavə et" />
      </form>
    </Modal>
  );
}
