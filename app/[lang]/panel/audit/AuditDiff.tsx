// Backend hər dəyişiklikdə bütün sahələrin köhnə və yeni dəyərini JSON kimi yazır
// (DbContext.SaveChanges). Burada yalnız dəyişən sahələr göstərilir.

"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { usePanelFormat } from "../shared/format";

type Values = Record<string, unknown>;

// Hər dəyişiklikdə avtomatik yenilənən texniki sahələr — istifadəçiyə heç nə demir, tam gizlədilir.
const NOISE_FIELDS = new Set(["UpdatedAt", "SearchVector"]);

// Yalnız texniki mənası olan sahələr — açıq şəkildə "Texniki məlumatlar" altında göstərilir.
const TECHNICAL_FIELDS = new Set(["Id", "xmin"]);

// GUID kimi görünən dəyərlər adi istifadəçiyə məlumat vermir — texniki bölməyə keçir.
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

function parse(json: string | null): Values | null {
  if (!json) return null;
  try {
    const value: unknown = JSON.parse(json);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Values) : null;
  } catch {
    return null;
  }
}

/** Sahə adının insan dilinə tərcüməsi; bilinməyən adlar olduğu kimi qalır. */
function useFieldLabel() {
  const t = useTranslations("panel.audit");
  return useCallback(
    (field: string) => {
      if (t.has(`fields.${field}`)) return t(`fields.${field}`);
      if (field.endsWith("Id")) {
        const prefix = field.slice(0, -2);
        if (t.has(`entities.${prefix}`)) return t("fieldWithId", { name: t(`entities.${prefix}`) });
        if (t.has(`fields.${prefix}`)) return t("fieldWithId", { name: t(`fields.${prefix}`) });
      }
      return field;
    },
    [t],
  );
}

/** JSON dəyərinin cari dildə oxunaqlı göstərilişi. */
function useShowValue() {
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  return useCallback(
    (value: unknown): string => {
      if (value === null || value === undefined || value === "") return "—";
      if (typeof value === "boolean") return value ? tc("yes") : tc("no");
      if (typeof value === "object") return JSON.stringify(value);
      if (typeof value === "string" && ISO_DATE_RE.test(value)) {
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) return fmt.dateTime(value);
      }
      return String(value);
    },
    [tc, fmt],
  );
}

/** Sahə "adi" bölmədə göstəriləcək, yoxsa texniki bölməyə keçəcək? */
function isTechnical(field: string, value: unknown): boolean {
  if (TECHNICAL_FIELDS.has(field) || NOISE_FIELDS.has(field)) return true;
  return field.endsWith("Id") && typeof value === "string" && GUID_RE.test(value);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function TechnicalToggle({ rows, columns }: { rows: [string, unknown, unknown?][]; columns: 2 | 3 }) {
  const t = useTranslations("panel.audit");
  const fieldLabel = useFieldLabel();
  const show = useShowValue();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="panel-btn panel-btn-sm"
        style={{ marginTop: 8 }}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? t("diff.hideTechnical") : t("diff.showTechnical")}
      </button>
      {open && (
        <table className="data-table data-table-nested" style={{ marginTop: 8 }}>
          <thead>
            <tr>
              <th>{t("table.field")}</th>
              {columns === 3 && <th>{t("table.previous")}</th>}
              <th>{columns === 3 ? t("table.new") : t("table.value")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([field, before, after]) => (
              <tr key={field}>
                <td>{fieldLabel(field)} <small>({field})</small></td>
                {columns === 3 && <td>{show(before)}</td>}
                <td>{show(after ?? before)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export function AuditDiff({ oldValues, newValues }: { oldValues: string | null; newValues: string | null }) {
  const t = useTranslations("panel.audit");
  const fieldLabel = useFieldLabel();
  const show = useShowValue();
  const before = parse(oldValues);
  const after = parse(newValues);

  // JSON oxunmadısa, ham mətni göstərmək məlumatı itirməkdən yaxşıdır.
  if ((oldValues && !before) || (newValues && !after)) {
    return (
      <>
        {oldValues && <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{oldValues}</pre>}
        {newValues && <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{newValues}</pre>}
      </>
    );
  }

  if (!before && !after) return <p>{t("diff.noData")}</p>;

  // Yeni qeyd və ya silinmə: yalnız bir tərəf var.
  if (!before || !after) {
    const single = (after ?? before)!;
    const entries = Object.entries(single).filter(
      ([k, v]) => !NOISE_FIELDS.has(k) && v !== null && v !== "",
    );
    const main = entries.filter(([k, v]) => !isTechnical(k, v));
    const technical = entries.filter(([k, v]) => isTechnical(k, v));
    return (
      <>
        <strong>{after ? t("diff.created") : t("diff.deleted")}</strong>
        <table className="data-table data-table-nested">
          <tbody>
            {main.map(([field, value]) => (
              <tr key={field}>
                <td>{fieldLabel(field)}</td>
                <td>{show(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {technical.length > 0 && (
          <TechnicalToggle rows={technical.map(([f, v]) => [f, v] as [string, unknown, unknown?])} columns={2} />
        )}
      </>
    );
  }

  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  const changed = keys.filter((k) => !same(before[k], after[k]));
  const meaningful = changed.filter((k) => !NOISE_FIELDS.has(k) && !isTechnical(k, before[k]) && !isTechnical(k, after[k]));
  const technical = changed.filter((k) => NOISE_FIELDS.has(k) || isTechnical(k, before[k]) || isTechnical(k, after[k]));
  const rows = meaningful.length > 0 ? meaningful : changed.filter((k) => !NOISE_FIELDS.has(k));

  if (rows.length === 0 && technical.length === 0) return <p>{t("diff.noChanges")}</p>;

  return (
    <>
      {rows.length > 0 && (
        <>
          <strong>{t("diff.changedFields", { count: rows.length })}</strong>
          <table className="data-table data-table-nested">
            <thead>
              <tr>
                <th>{t("table.field")}</th>
                <th>{t("table.previous")}</th>
                <th>{t("table.new")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((field) => (
                <tr key={field}>
                  <td>{fieldLabel(field)}</td>
                  <td>{show(before[field])}</td>
                  <td>{show(after[field])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {technical.length > 0 && (
        <TechnicalToggle
          rows={technical.map((f) => [f, before[f], after[f]] as [string, unknown, unknown?])}
          columns={3}
        />
      )}
    </>
  );
}
