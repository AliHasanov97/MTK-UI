"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  updateEmployeeSection,
  type EmployeeDetail,
  type EmployeeForm,
} from "../../../../lib/api/hr";
import { Modal } from "../../../Modal";
import { employeeToForm } from "../EmployeeForm";
import { EMPLOYEE_SECTIONS, type EmployeeSectionKey } from "../EmployeeSections";
import { FormActions } from "../../../shared/ui/FormActions";
import { useErrorMessages } from "../../../shared/errors";

/** İşçi məlumatlarının bir bölməsini (şəxsi, ailə, əlaqə…) redaktə edir. */
export function EditSectionModal({
  section,
  employee,
  accessToken,
  onClose,
  onSaved,
}: {
  section: EmployeeSectionKey;
  employee: EmployeeDetail;
  accessToken: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.hr.employees.sections");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [form, setForm] = useState<EmployeeForm>(() => employeeToForm(employee));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const def = EMPLOYEE_SECTIONS[section];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateEmployeeSection(accessToken, employee.id, form, def.keys);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t(section)} wide onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {def.render({ form, setForm })}
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}
