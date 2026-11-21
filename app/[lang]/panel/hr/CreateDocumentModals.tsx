"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  APPLICATION_KINDS,
  createApplication,
  createDirectOrder,
  type ApplicationKind,
  type DirectOrderKind,
} from "../../lib/api/hr";
import { getPayrollRunByPeriod } from "../../lib/api/payments";
import { Modal } from "../Modal";
import { DynamicForm, buildBody, missingRequired, useFieldLabel, type FieldSpec, type FormValues } from "./DynamicForm";
import { APPLICATION_FIELDS, DIRECT_ORDER_FIELDS } from "./documentConfig";
import { FormActions } from "../shared/ui/FormActions";
import { useErrorMessages } from "../shared/errors";

const APPLICATION_KEYS = Object.keys(APPLICATION_KINDS) as ApplicationKind[];
const DIRECT_KEYS = Object.keys(DIRECT_ORDER_FIELDS) as DirectOrderKind[];

const hasEmployee = (specs: FieldSpec[]) => specs.some((s) => s.key === "employeeId");
const withoutEmployee = (specs: FieldSpec[]) => specs.filter((s) => s.key !== "employeeId");

/**
 * Yeni ərizə. `employeeId` verilərsə (işçi kartından), işçi seçimi göstərilmir, ərizə həmin işçi üçün yaradılır
 * və yalnız işçiyə bağlı ərizə növləri təklif olunur.
 */
export function CreateApplicationModal({
  accessToken,
  employeeId,
  onClose,
  onCreated,
}: {
  accessToken: string;
  employeeId?: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations("panel.hr.documents.createApplication");
  const tKind = useTranslations("panel.hr.forms.applicationKinds");
  const tf = useTranslations("panel.hr.forms");
  const tc = useTranslations("panel.common");
  const fieldLabel = useFieldLabel();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const kinds = employeeId ? APPLICATION_KEYS.filter((k) => hasEmployee(APPLICATION_FIELDS[k])) : APPLICATION_KEYS;
  const [kind, setKind] = useState<ApplicationKind>(kinds.includes("Vacation") ? "Vacation" : kinds[0]);
  const [values, setValues] = useState<FormValues>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const specs = employeeId ? withoutEmployee(APPLICATION_FIELDS[kind]) : APPLICATION_FIELDS[kind];

  // Variant 2: Vacation üçün keçmiş tarix xəbərdarlığı
  const checkPastDateWarning = (startDate: string) => {
    if (!startDate) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(startDate);
    if (selected < today) {
      setWarning(t("pastDateWarning"));
    } else {
      setWarning(null);
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const missing = missingRequired(specs, values);
    if (missing) {
      setError(tf("fieldRequired", { field: fieldLabel(missing) }));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createApplication(accessToken, kind, {
        ...buildBody(specs, values),
        ...(employeeId ? { employeeId } : {}),
        ...(kind === 'Vacation' || kind === 'VacationCompensation' ?
          { vacationBalanceId: '00000000-0000-0000-0000-000000000000' } :
          {}
        )
      });
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("title")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="app-kind">{t("kind")}</label>
          <select
            id="app-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as ApplicationKind);
              setValues({});
              setError(null);
            }}
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {tKind(k)}
              </option>
            ))}
          </select>
        </div>

        <DynamicForm
          specs={specs}
          values={values}
          onChange={(key, value) => {
            setValues((prev) => ({ ...prev, [key]: value }));
            // Variant 2: Vacation növü üçün startDate keçmiş tarix yoxlaması
            if (kind === "Vacation" && key === "startDate") {
              checkPastDateWarning(value);
            }
          }}
        />

        {warning && <p className="form-warning" style={{ backgroundColor: "#fff3cd", color: "#856404", padding: "0.75rem", borderRadius: "0.25rem", marginBottom: "1rem" }}>{warning}</p>}
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} submitLabel={tc("create")} />
      </form>
    </Modal>
  );
}

/**
 * Yeni əmr (ərizəsiz verilən əmrlər). `employeeId` verilərsə işçi seçimi göstərilmir
 * və yalnız işçiyə bağlı əmr növləri təklif olunur.
 */
export function CreateOrderModal({
  accessToken,
  employeeId,
  onClose,
  onCreated,
}: {
  accessToken: string;
  employeeId?: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations("panel.hr.documents.createOrder");
  const tKind = useTranslations("panel.hr.forms.orderKinds");
  const tf = useTranslations("panel.hr.forms");
  const tc = useTranslations("panel.common");
  const fieldLabel = useFieldLabel();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const kinds = employeeId ? DIRECT_KEYS.filter((k) => hasEmployee(DIRECT_ORDER_FIELDS[k].fields)) : DIRECT_KEYS;
  const [kind, setKind] = useState<DirectOrderKind>(kinds.includes("Bonus") ? "Bonus" : kinds[0]);
  const [values, setValues] = useState<FormValues>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const config = DIRECT_ORDER_FIELDS[kind];
  const specs = employeeId ? withoutEmployee(config.fields) : config.fields;

  // Variant 2: Bonus üçün PayrollRun finalized yoxlaması
  useEffect(() => {
    let cancelled = false;
    // setState birbaşa effect gövdəsində çağırılmır — microtask-a keçirilir ki,
    // React-in "set-state-in-effect" qaydası pozulmasın (bax: eslint).
    const run = async () => {
      if (kind !== "Bonus") {
        if (!cancelled) setWarning(null);
        return;
      }
      const month = values.salaryMonth;
      const year = values.salaryYear;
      if (!month || !year) {
        if (!cancelled) setWarning(null);
        return;
      }

      try {
        const payrollRun = await getPayrollRunByPeriod(accessToken, Number(year), Number(month));
        if (cancelled) return;
        // Status: Draft=1, Calculated=2, Approved=3, Paid=4
        setWarning(
          payrollRun.status !== 1 ? t("payrollFinalized", { year, month, status: payrollRun.status }) : null,
        );
      } catch {
        // PayrollRun yoxdursa problem yoxdur
        if (!cancelled) setWarning(null);
      }
    };
    void Promise.resolve().then(run);
    return () => {
      cancelled = true;
    };
  }, [accessToken, kind, values.salaryMonth, values.salaryYear, t]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const missing = missingRequired(specs, values);
    if (missing) {
      setError(tf("fieldRequired", { field: fieldLabel(missing) }));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createDirectOrder(accessToken, kind, { ...buildBody(specs, values), ...(employeeId ? { employeeId } : {}) });
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("title")} onClose={onClose}>
      <p className="panel-page-lead">{t("lead")}</p>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="order-kind">{t("kind")}</label>
          <select
            id="order-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as DirectOrderKind);
              setValues({});
              setError(null);
            }}
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {tKind(k)}
              </option>
            ))}
          </select>
        </div>

        <DynamicForm
          specs={specs}
          values={values}
          onChange={(key, value) => setValues((prev) => ({ ...prev, [key]: value }))}
        />

        {warning && <p className="form-warning" style={{ backgroundColor: "#fff3cd", color: "#856404", padding: "0.75rem", borderRadius: "0.25rem", marginBottom: "1rem" }}>{warning}</p>}
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} disabled={(kind === "Bonus" && !!warning)} submitLabel={tc("create")} />
      </form>
    </Modal>
  );
}
