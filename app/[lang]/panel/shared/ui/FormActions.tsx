"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/**
 * Formanın alt sətri: "Ləğv et" + submit düyməsi. 40+ formada eyni markup
 * təkrarlanırdı (bax: KOMPONENTLESDIRME.md, Mərhələ 1).
 *
 *   <FormActions onCancel={onClose} saving={saving} submitLabel={t("create")} />
 *
 * `onCancel` verilməzsə düymə yenə görünür, sadəcə heç nə etmir - əvvəlki
 * davranışı qoruyur (PaymentForm kimi opsional cancel halları).
 */
export function FormActions({
  onCancel,
  saving = false,
  submitLabel,
  cancelLabel,
  disabled = false,
}: {
  onCancel?: () => void;
  /** Saxlanılır. mətni və düymənin bloklanması. */
  saving?: boolean;
  /** Submit düyməsinin mətni (saving halı komponentdə idarə olunur). */
  submitLabel?: ReactNode;
  cancelLabel?: string;
  /** saving-dən əlavə bloklama şərti (məs. seçim edilməyibsə). */
  disabled?: boolean;
}) {
  const t = useTranslations("panel.common");
  return (
    <div className="form-actions">
      <button type="button" className="panel-btn" onClick={onCancel}>
        {cancelLabel ?? t("cancel")}
      </button>
      <button type="submit" className="panel-btn panel-btn-primary" disabled={saving || disabled}>
        {saving ? t("saving") : (submitLabel ?? t("save"))}
      </button>
    </div>
  );
}
