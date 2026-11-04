"use client";

import {
  EDUCATION_LEVELS,
  EMPLOYMENT_TYPES,
  GENDERS,
  MARITAL_STATUSES,
  MILITARY_SERVICES,
  WORKING_DAYS,
  optionLabel,
  type EmployeeDetail,
} from "../../../../lib/api/hr";
import { formatDate } from "../../shared";
import type { EmployeeSectionKey } from "../EmployeeSections";
import { experienceText, money, yesNo } from "./employeeDetailFormat";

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
  return (
    <section className="hr-section">
      <h3 className="hr-section-title">
        {title}
        <button type="button" className="panel-btn panel-btn-sm hr-section-edit" onClick={() => onEdit(section)}>
          Redaktə et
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
  return (
    <>
      <InfoSection title="Şəxsi məlumatlar" section="personal" onEdit={onEdit}>
        <KV label="Cins" value={optionLabel(GENDERS, e.gender)} />
        <KV label="Doğum tarixi" value={formatDate(e.birthDate)} />
        <KV label="Milliyyət" value={e.nationality} />
        <KV label="FİN kod" value={e.finCode} />
        <KV label="Şəxsiyyət vəsiqəsi" value={e.idCardNumber} />
        <KV label="SSN" value={e.socialSecurityNumber} />
      </InfoSection>

      <InfoSection title="Ailə və sosial vəziyyət" section="family" onEdit={onEdit}>
        <KV label="Ailə vəziyyəti" value={optionLabel(MARITAL_STATUSES, e.maritalStatus)} />
        <KV label="Uşaqların sayı" value={e.numberOfChildren} />
        <KV label="14 yaşadək uşaqlar" value={e.childrenUnder14Count} />
        <KV label="Hərbi xidmət" value={optionLabel(MILITARY_SERVICES, e.militaryService)} />
        <KV label="Təhsil" value={optionLabel(EDUCATION_LEVELS, e.education)} />
        <KV label="Veteran" value={yesNo(e.veteran)} />
        <KV label="Əlillik" value={yesNo(e.disability)} />
        <KV label="Qarabağ və azad olunmuş ərazilərdə" value={yesNo(e.isKarabakhWorker)} />
        <KV label="Tək valideyn" value={yesNo(e.isSingleParent)} />
        <KV label="Əlil uşağı var" value={yesNo(e.hasDisabledChild)} />
      </InfoSection>

      <InfoSection title="Əlaqə" section="contact" onEdit={onEdit}>
        <KV label="Mobil telefon" value={e.phoneNumber} />
        <KV label="Ev telefonu" value={e.homePhoneNumber} />
        <KV label="E-poçt" value={e.email} />
        <KV label="Qeydiyyat ünvanı" value={e.registeredAddress} wide />
        <KV label="Faktiki ünvan" value={e.currentAddress} wide />
      </InfoSection>

      <InfoSection title="İş məlumatları" section="work" onEdit={onEdit}>
        <KV label="Vəzifə" value={e.job?.name} />
        <KV label="İş rejimi" value={optionLabel(EMPLOYMENT_TYPES, e.employmentType)} />
        <KV label="İş həftəsi" value={optionLabel(WORKING_DAYS, e.workingDays)} />
        <KV label="İllik əsas məzuniyyət" value={`${e.vacationDays} gün`} />
        <KV label="Ümumi iş stajı" value={experienceText(e.totalWorkExperience)} />
        <KV label="Bu təşkilatdakı staj" value={experienceText(e.organizationWorkExperience)} />
      </InfoSection>

      <InfoSection title="Müqavilə və bank" section="bank" onEdit={onEdit}>
        <KV label="Əmək müqaviləsi №" value={e.contractNumber} />
        <KV label="Əsas əmək haqqı" value={money(e.baseSalary)} />
        <KV label="Maaş bankı" value={e.salaryBankName} />
        <KV label="Bank hesabı" value={e.employeeBankAccountNumber} />
        <KV label="Qeydə alan" value={e.createdBy?.name} />
      </InfoSection>
    </>
  );
}
