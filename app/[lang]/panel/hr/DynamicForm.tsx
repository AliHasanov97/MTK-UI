"use client";

import { useTranslations } from "next-intl";
import {
  CALENDAR_DAY_TYPES,
  DISCIPLINARY_TYPES,
  EMPLOYMENT_TYPES,
  GENDERS,
  toIso,
  type Option,
} from "../../lib/api/hr";
import { EmployeePicker, JobPicker } from "./Pickers";
import { DateInput } from "../../components/DateInput";

export type FieldSpec = {
  key: string;
  label: string;
  kind: "text" | "textarea" | "number" | "date" | "select" | "employee" | "job";
  required?: boolean;
  options?: Option[];
  /** DateTimeOffset sahələri UTC ISO kimi, DateOnly sahələri "yyyy-MM-dd" kimi göndərilir. */
  dateOnly?: boolean;
  hint?: string;
  min?: number;
  max?: number;
};

export const SELECT_OPTIONS = { GENDERS, EMPLOYMENT_TYPES, DISCIPLINARY_TYPES, CALENDAR_DAY_TYPES };

export type FormValues = Record<string, string>;

/**
 * `documentConfig.ts` sahə təsvirləri data faylıdır (hook işlədilə bilməz), ona görə
 * etiketlər orada Azərbaycanca saxlanılır. Görünən mətn üçün AZ etiket → mesaj açarı
 * xəritəsi burada saxlanılır.
 */
const LABEL_KEYS: Record<string, string> = {
  Soyad: "surname",
  Ad: "name",
  "Ata adı": "fathersName",
  Cins: "gender",
  Telefon: "telephone",
  "Ev telefonu": "homePhone",
  Ünvan: "address",
  Vəzifə: "job",
  "İşə başlama tarixi": "jobStartDate",
  İşçi: "employee",
  "Yeni vəzifə": "newJob",
  "Dəyişiklik tarixi": "changeDate",
  "Kompensasiya ediləcək gün sayı": "compensationDays",
  Qeyd: "notes",
  "Başlanğıc tarixi": "startDate",
  "Bitmə tarixi": "endDate",
  "Gün sayı": "daysCount",
  Səbəb: "reason",
  "Yeni iş rejimi": "newEmploymentType",
  "Əmrin icrasına nəzarət edən": "orderSupervisor",
  "İşə qayıtma tarixi": "returnDate",
  "Mükafat məbləği (₼)": "bonusAmount",
  "Maaş ayı": "salaryMonth",
  "Maaş ili": "salaryYear",
  "Qeyb tarixi": "absenceDate",
  Növ: "type",
  Tarix: "date",
};

const HINT_KEYS: Record<string, string> = {
  "Bitmə tarixi və ya gün sayından yalnız birini doldurun. Bayram günləri avtomatik çıxılır.": "vacationEnd",
  "Boş buraxsanız yalnız başlanğıc günü nəzərdə tutulur.": "workOnNonWorkdayEnd",
};

/** Seçim (select) dəyərlərinin etiketləri hansı `panel.hr.enums` qrupundan gəlir. */
const OPTION_GROUPS: Record<string, string> = {
  gender: "gender",
  newEmploymentType: "employmentTypes",
  disciplinaryType: "disciplinaryTypes",
  salaryMonth: "months",
};

/** Sahə etiketini cari dilə çevirən funksiya (`documentConfig` mətnini açar xəritəsi ilə əvəz edir). */
export function useFieldLabel() {
  const t = useTranslations("panel.hr.forms");
  return (spec: Pick<FieldSpec, "label">) => {
    const key = LABEL_KEYS[spec.label];
    return key && t.has(`labels.${key}`) ? t(`labels.${key}`) : spec.label;
  };
}

/** Doldurulmuş formu API gövdəsinə çevirir: boş sahə göndərilmir, tarix/rəqəm uyğun tipə salınır. */
export function buildBody(specs: FieldSpec[], values: FormValues): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const spec of specs) {
    const raw = (values[spec.key] ?? "").trim();
    if (raw === "") continue;
    if (spec.kind === "number" || spec.kind === "select") {
      body[spec.key] = Number(raw);
    } else if (spec.kind === "date") {
      body[spec.key] = spec.dateOnly ? raw : toIso(raw);
    } else {
      body[spec.key] = raw;
    }
  }
  return body;
}

/** Məcburi sahə boş qalıbsa, həmin sahəni qaytarır (mesajı çağıran tərəf tərcümə edir). */
export function missingRequired(specs: FieldSpec[], values: FormValues): FieldSpec | null {
  return specs.find((s) => s.required && (values[s.key] ?? "").trim() === "") ?? null;
}

export function DynamicForm({
  specs,
  values,
  onChange,
}: {
  specs: FieldSpec[];
  values: FormValues;
  onChange: (key: string, value: string) => void;
}) {
  const t = useTranslations("panel.hr.forms");
  const te = useTranslations("panel.hr.enums");
  const fieldLabel = useFieldLabel();

  const hintText = (hint: string) => {
    const key = HINT_KEYS[hint];
    return key && t.has(`hints.${key}`) ? t(`hints.${key}`) : hint;
  };

  const optionText = (spec: FieldSpec, option: Option) => {
    const group = OPTION_GROUPS[spec.key];
    const key = group ? `${group}.${option.value}` : null;
    return key && te.has(key) ? te(key) : option.label;
  };

  return (
    <>
      {specs.map((spec) => {
        const id = `dyn-${spec.key}`;
        const value = values[spec.key] ?? "";
        return (
          <div className="form-field" key={spec.key}>
            <label htmlFor={id}>
              {fieldLabel(spec)}
              {spec.required ? " *" : ""}
            </label>
            {spec.kind === "employee" ? (
              <EmployeePicker value={value} onChange={(v) => onChange(spec.key, v)} />
            ) : spec.kind === "job" ? (
              <JobPicker value={value} onChange={(v) => onChange(spec.key, v)} />
            ) : spec.kind === "select" ? (
              <select id={id} value={value} onChange={(e) => onChange(spec.key, e.target.value)}>
                <option value="">{t("selectPlaceholder")}</option>
                {spec.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {optionText(spec, o)}
                  </option>
                ))}
              </select>
            ) : spec.kind === "textarea" ? (
              <textarea id={id} rows={3} value={value} onChange={(e) => onChange(spec.key, e.target.value)} />
            ) : spec.kind === "date" ? (
              <DateInput
                id={id}
                value={value}
                onChange={(e) => onChange(spec.key, e.target.value)}
              />
            ) : (
              <input
                id={id}
                type={spec.kind === "number" ? "number" : "text"}
                min={spec.min}
                max={spec.max}
                value={value}
                onChange={(e) => onChange(spec.key, e.target.value)}
              />
            )}
            {spec.hint && <span className="vendor-cell-sub">{hintText(spec.hint)}</span>}
          </div>
        );
      })}
    </>
  );
}
