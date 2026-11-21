"use client";

import { useTranslations } from "next-intl";
import {
  EDUCATION_LEVELS,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  GENDERS,
  MARITAL_STATUSES,
  MILITARY_SERVICES,
  WORKING_DAYS,
  type EmployeeForm,
  type Option,
} from "../../../lib/api/hr";
import { JobPicker } from "../Pickers";

function Select({
  id,
  label,
  value,
  options,
  onChange,
  allowEmpty,
  group,
}: {
  id: string;
  label: string;
  value: string | number;
  options: Option[];
  onChange: (value: string) => void;
  allowEmpty?: boolean;
  /** `panel.hr.enums` alt qrupu — seçim etiketləri oradan tərcümə olunur. */
  group: string;
}) {
  const te = useTranslations("panel.hr.enums");
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {allowEmpty && <option value="">—</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {te.has(`${group}.${o.value}`) ? te(`${group}.${o.value}`) : o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export type FieldsProps = {
  form: EmployeeForm;
  setForm: (updater: (prev: EmployeeForm) => EmployeeForm) => void;
};

import { DateInput } from "../../../components/DateInput";

function useFieldHelpers({ form, setForm }: FieldsProps) {
  const t = useTranslations("panel.hr.employees.fields");
  const set = <K extends keyof EmployeeForm>(key: K, value: EmployeeForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const input = (
    id: keyof EmployeeForm,
    labelKey: string,
    extra?: React.InputHTMLAttributes<HTMLInputElement> & { wide?: boolean },
  ) => {
    const { wide, ...rest } = extra ?? {};
    return (
      <div className={`form-field${wide ? " form-field-wide" : ""}`}>
        <label htmlFor={`emp-${id}`}>{t(labelKey)}</label>
        {rest.type === "date" ? (
          <DateInput
            id={`emp-${id}`}
            value={String(form[id] ?? "")}
            onChange={(e) => set(id, e.target.value as never)}
            required={rest.required}
            min={typeof rest.min === "string" ? rest.min : undefined}
            max={typeof rest.max === "string" ? rest.max : undefined}
          />
        ) : (
          <input
            id={`emp-${id}`}
            value={String(form[id] ?? "")}
            onChange={(e) => set(id, e.target.value as never)}
            {...rest}
          />
        )}
      </div>
    );
  };

  const check = (id: keyof EmployeeForm, labelKey: string) => (
    <label>
      <input type="checkbox" checked={Boolean(form[id])} onChange={(e) => set(id, e.target.checked as never)} />
      {t(labelKey)}
    </label>
  );

  return { set, input, check };
}

function PersonalFields(props: FieldsProps) {
  const t = useTranslations("panel.hr.employees.fields");
  const { set, input } = useFieldHelpers(props);
  return (
    <div className="hr-grid">
      {input("surname", "surname", { required: true })}
      {input("name", "name", { required: true })}
      {input("fathersName", "fathersName", { required: true })}
      <Select
        id="emp-gender"
        label={t("gender")}
        value={props.form.gender}
        options={GENDERS}
        group="gender"
        onChange={(v) => set("gender", Number(v))}
      />
      {input("birthDate", "birthDate", { type: "date" })}
      {input("nationality", "nationality")}
      {input("finCode", "finCode", { maxLength: 20 })}
      {input("idCardNumber", "idCardNumber")}
      {input("socialSecurityNumber", "socialSecurityNumber")}
    </div>
  );
}

function FamilyFields(props: FieldsProps) {
  const t = useTranslations("panel.hr.employees.fields");
  const { set, input, check } = useFieldHelpers(props);
  const { form } = props;
  return (
    <>
      <div className="hr-grid">
        <Select
          id="emp-marital"
          label={t("maritalStatus")}
          value={form.maritalStatus}
          options={MARITAL_STATUSES}
          group="maritalStatuses"
          allowEmpty
          onChange={(v) => set("maritalStatus", v)}
        />
        {input("numberOfChildren", "numberOfChildren", { type: "number", min: 0 })}
        {input("childrenUnder14Count", "childrenUnder14Count", { type: "number", min: 0 })}
        <Select
          id="emp-military"
          label={t("militaryService")}
          value={form.militaryService}
          options={MILITARY_SERVICES}
          group="militaryServices"
          allowEmpty
          onChange={(v) => set("militaryService", v)}
        />
        <Select
          id="emp-education"
          label={t("education")}
          value={form.education}
          options={EDUCATION_LEVELS}
          group="educationLevels"
          allowEmpty
          onChange={(v) => set("education", v)}
        />
      </div>
      <div className="hr-checks">
        {check("veteran", "veteran")}
        {check("disability", "disability")}
        {check("isKarabakhWorker", "karabakhWorker")}
        {check("isSingleParent", "singleParent")}
        {check("hasDisabledChild", "disabledChild")}
      </div>
    </>
  );
}

function ContactFields(props: FieldsProps) {
  const { input } = useFieldHelpers(props);
  return (
    <div className="hr-grid">
      {input("phoneNumber", "phoneNumber", { maxLength: 20 })}
      {input("homePhoneNumber", "homePhoneNumber", { maxLength: 20 })}
      {input("email", "email", { type: "email" })}
      {input("registeredAddress", "registeredAddress", { wide: true })}
      {input("currentAddress", "currentAddress", { wide: true })}
    </div>
  );
}

function WorkFields(props: FieldsProps & { mode: "create" | "edit" }) {
  const t = useTranslations("panel.hr.employees.fields");
  const ts = useTranslations("panel.hr.employees.sections");
  const { set, input } = useFieldHelpers(props);
  const { form, mode } = props;
  return (
    <>
      {mode === "create" ? (
        <div className="hr-grid">
          <div className="form-field">
            <label>{t("job")}</label>
            <JobPicker value={form.jobId} onChange={(id) => set("jobId", id)} />
          </div>
          {input("startWorkDate", "startWorkDate", { type: "date", required: true })}
        </div>
      ) : (
        <p className="hr-note">{ts("jobChangeNote")}</p>
      )}
      <div className="hr-grid">
        <Select
          id="emp-type"
          label={t("employmentType")}
          value={form.employmentType}
          options={EMPLOYMENT_TYPES}
          group="employmentTypes"
          onChange={(v) => set("employmentType", Number(v))}
        />
        <Select
          id="emp-wdays"
          label={t("workingDays")}
          value={form.workingDays}
          options={WORKING_DAYS}
          group="workingDays"
          onChange={(v) => set("workingDays", v)}
        />
        {input("vacationDays", "vacationDays", { type: "number", min: 0 })}
        {mode === "edit" && (
          <Select
            id="emp-status"
            label={t("status")}
            value={form.isActive}
            options={EMPLOYEE_STATUSES}
            group="employeeStatuses"
            onChange={(v) => set("isActive", Number(v))}
          />
        )}
      </div>
    </>
  );
}

function BankFields(props: FieldsProps) {
  const { input } = useFieldHelpers(props);
  return (
    <div className="hr-grid">
      {input("contractNumber", "contractNumber")}
      {input("baseSalary", "baseSalary", { type: "number", min: 0, step: "0.01" })}
      {input("salaryBankName", "salaryBank")}
      {input("employeeBankAccountNumber", "bankAccount")}
    </div>
  );
}

/** İşçi kartındakı hər bölmə: başlıq, redaktədə göndəriləcək sahələr və forma hissəsi. */
export type EmployeeSectionKey = "personal" | "family" | "contact" | "work" | "bank";

export const EMPLOYEE_SECTIONS: Record<
  EmployeeSectionKey,
  { keys: (keyof EmployeeForm)[]; render: (props: FieldsProps) => React.ReactNode }
> = {
  personal: {
    keys: ["surname", "name", "fathersName", "gender", "birthDate", "nationality", "finCode", "idCardNumber", "socialSecurityNumber"],
    render: (p) => <PersonalFields {...p} />,
  },
  family: {
    keys: [
      "maritalStatus", "numberOfChildren", "childrenUnder14Count", "militaryService", "education",
      "veteran", "disability", "isKarabakhWorker", "isSingleParent", "hasDisabledChild",
    ],
    render: (p) => <FamilyFields {...p} />,
  },
  contact: {
    keys: ["phoneNumber", "homePhoneNumber", "email", "registeredAddress", "currentAddress"],
    render: (p) => <ContactFields {...p} />,
  },
  work: {
    keys: ["employmentType", "workingDays", "vacationDays", "isActive"],
    render: (p) => <WorkFields {...p} mode="edit" />,
  },
  bank: {
    keys: ["contractNumber", "baseSalary", "salaryBankName", "employeeBankAccountNumber"],
    render: (p) => <BankFields {...p} />,
  },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="hr-section">
      <h3 className="hr-section-title">{title}</h3>
      {children}
    </section>
  );
}

/** Yeni işçi yaradarkən bütün bölmələr bir formada göstərilir. */
export function EmployeeFormFields({ form, setForm }: FieldsProps) {
  const ts = useTranslations("panel.hr.employees.sections");
  const props = { form, setForm };
  return (
    <>
      <Section title={ts("personal")}>
        <PersonalFields {...props} />
      </Section>
      <Section title={ts("family")}>
        <FamilyFields {...props} />
      </Section>
      <Section title={ts("contact")}>
        <ContactFields {...props} />
      </Section>
      <Section title={ts("work")}>
        <WorkFields {...props} mode="create" />
      </Section>
      <Section title={ts("bank")}>
        <BankFields {...props} />
      </Section>
    </>
  );
}
