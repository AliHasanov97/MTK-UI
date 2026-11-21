"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { convertApplication, type LaborCodeCase } from "../../lib/api/hr";
import { Modal } from "../Modal";
import { LaborCaseSelect } from "./LaborCaseSelect";
import { DateInput } from "../../components/DateInput";
import { FormActions } from "../shared/ui/FormActions";
import { useErrorMessages } from "../shared/errors";

/** Vakansiyaya müraciətin işə qəbul əmrə çevrilməsi əlavə məlumat (müqavilə müddəti və əsası) tələb edir. */
export function ConvertJobApplicationModal({
  accessToken,
  applicationId,
  applicantName,
  data,
  onClose,
  onConverted,
}: {
  accessToken: string;
  applicationId: string;
  applicantName: string;
  /** Əmək Məcəlləsi maddələri — modal açılmazdan əvvəl yüklənir. */
  data: LaborCodeCase[];
  onClose: () => void;
  onConverted: () => void;
}) {
  const t = useTranslations("panel.hr.documents.convertJobApplication");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const articles = new Map(data.filter((c) => c.parentId === null).map((c) => [c.id, c]));
  const cases = data.filter((c) => c.parentId !== null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [caseId, setCaseId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!caseId) {
      setError(t("caseRequired"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await convertApplication(accessToken, "JobApplication", applicationId, {
        startDate,
        endDate,
        laborCodeCaseId: caseId,
      });
      onConverted();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("title", { name: applicantName })} wide onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="conv-start">{t("contractStart")}</label>
          <DateInput id="conv-start" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="conv-end">{t("contractEnd")}</label>
          <DateInput id="conv-end" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="form-field">
          <span className="cal-label">{t("basis")}</span>
          <p className="hr-note" style={{ margin: "0 0 8px" }}>
            {t("basisHint")}
          </p>
          <LaborCaseSelect cases={cases} articles={articles} value={caseId} onChange={setCaseId} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} submitLabel={t("submit")} />
      </form>
    </Modal>
  );
}
