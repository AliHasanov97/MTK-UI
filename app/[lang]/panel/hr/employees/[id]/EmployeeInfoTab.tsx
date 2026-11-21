"use client";

import { useTranslations } from "next-intl";
import type { EmployeeDetail } from "../../../../lib/api/hr";
import { usePanelFormat } from "../../../shared/format";
import type { EmployeeSectionKey } from "../EmployeeSections";
import { useEmployeeDetailFormat } from "./employeeDetailFormat";

function KV({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`hr-kv-item${wide ? " hr-kv-item-wide" : ""}`}>
      <span className="hr-kv-label">{label}</span>
      <span className="hr-kv-value">{value === null || value === undefined || value === "" ? "—" : value}</span>
    </div>
  );
}

function InfoSection({
  title,
  section,
  onEdit,
  children,
}: {
  title: string;
  section: EmployeeSectionKey;
  onEdit: (section: EmployeeSectionKey) => void;
  children: React.ReactNode;
}) {
  const t = useTranslations("panel.common");
  return (
    <section className="hr-section">
      <h3 className="hr-section-title">
        {title}
        <button type="button" className="panel-btn panel-btn-sm hr-section-edit" onClick={() => onEdit(section)}>
          {t("edit")}
        </button>
      </h3>
      <div className="hr-kv">{children}</div>
    </section>
  );
}

export function InfoTab({
  employee: e,
  onEdit,
}: {
  employee: EmployeeDetail;
  onEdit: (s: EmployeeSectionKey) => void;
}) {
  const t = useTranslations("panel.hr.employees.info");
  const ts = useTranslations("panel.hr.employees.sections");
  const te = useTranslations("panel.hr.enums");
  const fmt = usePanelFormat();
  const { money, experienceText, yesNo } = useEmployeeDetailFormat();

  const enumText = (group: string, value: number | null | undefined) => {
    if (value === null || value === undefined) return "—";
    return te.has(`${group}.${value}`) ? te(`${group}.${value}`) : String(value);
  };

  return (
    <>
      <InfoSection title={ts("personal")} section="personal" onEdit={onEdit}>
        <KV label={t("gender")} value={enumText("gender", e.gender)} />
        <KV label={t("birthDate")} value={fmt.date(e.birthDate)} />
        <KV label={t("nationality")} value={e.nationality} />
        <KV label={t("finCode")} value={e.finCode} />
        <KV label={t("idCardNumber")} value={e.idCardNumber} />
        <KV label={t("ssn")} value={e.socialSecurityNumber} />
      </InfoSection>

      <InfoSection title={ts("family")} section="family" onEdit={onEdit}>
        <KV label={t("maritalStatus")} value={enumText("maritalStatuses", e.maritalStatus)} />
        <KV label={t("numberOfChildren")} value={e.numberOfChildren} />
        <KV label={t("childrenUnder14Count")} value={e.childrenUnder14Count} />
        <KV label={t("militaryService")} value={enumText("militaryServices", e.militaryService)} />
        <KV label={t("education")} value={enumText("educationLevels", e.education)} />
        <KV label={t("veteran")} value={yesNo(e.veteran)} />
        <KV label={t("disability")} value={yesNo(e.disability)} />
        <KV label={t("karabakhWorker")} value={yesNo(e.isKarabakhWorker)} />
        <KV label={t("singleParent")} value={yesNo(e.isSingleParent)} />
        <KV label={t("disabledChild")} value={yesNo(e.hasDisabledChild)} />
      </InfoSection>

      <InfoSection title={ts("contact")} section="contact" onEdit={onEdit}>
        <KV label={t("phoneNumber")} value={e.phoneNumber} />
        <KV label={t("homePhoneNumber")} value={e.homePhoneNumber} />
        <KV label={t("email")} value={e.email} />
        <KV label={t("registeredAddress")} value={e.registeredAddress} wide />
        <KV label={t("currentAddress")} value={e.currentAddress} wide />
      </InfoSection>

      <InfoSection title={ts("work")} section="work" onEdit={onEdit}>
        <KV label={t("job")} value={e.job?.name} />
        <KV label={t("employmentType")} value={enumText("employmentTypes", e.employmentType)} />
        <KV label={t("workingDays")} value={enumText("workingDays", e.workingDays)} />
        <KV label={t("annualVacation")} value={t("daysCount", { count: e.vacationDays })} />
        <KV label={t("totalExperience")} value={experienceText(e.totalWorkExperience)} />
        <KV label={t("organizationExperience")} value={experienceText(e.organizationWorkExperience)} />
      </InfoSection>

      <InfoSection title={ts("bank")} section="bank" onEdit={onEdit}>
        <KV label={t("contractNumber")} value={e.contractNumber} />
        <KV label={t("baseSalary")} value={money(e.baseSalary)} />
        <KV label={t("salaryBank")} value={e.salaryBankName} />
        <KV label={t("bankAccount")} value={e.employeeBankAccountNumber} />
        <KV label={t("createdBy")} value={e.createdBy?.name} />
      </InfoSection>
    </>
  );
}
