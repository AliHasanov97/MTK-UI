"use client";

import type { ReactNode } from "react";

/**
 * Formanın alt sətri: "Ləğv et" + submit düyməsi. 40+ formada eyni markup
 * təkrarlanırdı (bax: KOMPONENTLESDIRME.md, Mərhələ 1).
 *
 *   <FormActions onCancel={onClose} saving={saving} submitLabel="Yarat" />
 *
 * `onCancel` verilməzsə düymə yenə görünür, sadəcə heç nə etmir — əvvəlki
 * davranışı qoruyur (PaymentForm kimi opsional cancel halları).
 */
export function FormActions({
  onCancel,
  saving = false,
  submitLabel = "Saxla",
  cancelLabel = "Ləğv et",
  disabled = false,
}: {
  onCancel?: () => void;
  /** Saxlanılır… mətni və düymənin bloklanması. */
  saving?: boolean;
  /** Submit düyməsinin mətni (saving halı komponentdə idarə olunur). */
  submitLabel?: ReactNode;
  cancelLabel?: string;
  /** saving-dən əlavə bloklama şərti (məs. seçim edilməyibsə). */
  disabled?: boolean;
}) {
  return (
    <div className="form-actions">
      <button type="button" className="panel-btn" onClick={onCancel}>
        {cancelLabel}
      </button>
      <button type="submit" className="panel-btn panel-btn-primary" disabled={saving || disabled}>
        {saving ? "Saxlanılır…" : submitLabel}
      </button>
    </div>
  );
}
