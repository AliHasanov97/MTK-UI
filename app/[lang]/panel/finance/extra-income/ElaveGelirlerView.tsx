"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useCanDoEverything } from "../../../lib/auth/roles";
import { createTransaction } from "../../../lib/api/payments";
import { uploadFileAttachment } from "../../../lib/api/fileAttachments";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { PageHeader } from "../../shared/ui/PageHeader";

// Resident apartment/garage charges already post income automatically through
// the payment flow (Ödənişlərin daxil edilməsi) — this list is for income that
// has nothing to do with a charge: common-area rental, fines, interest, etc.
// `value` backend-ə gedən kateqoriya mətnidir, `key` isə tərcümə açarıdır.
const INCOME_CATEGORIES = [
  { value: "Ümumi sahələrin icarəsi", key: "commonAreaRent" },
  { value: "Avtodayanacaq (qonaq) haqqı", key: "parking" },
  { value: "Reklam / antena yerləşdirilməsi", key: "advertising" },
  { value: "Cərimə", key: "fine" },
  { value: "Bank faizi", key: "bankInterest" },
  { value: "Sponsorluq / ianə", key: "sponsorship" },
  { value: "Satılan materialın dəyəri", key: "soldMaterial" },
  { value: "Digər", key: "other" },
] as const;

const OTHER_CATEGORY = "Digər";
export function ElaveGelirlerView() {
  const t = useTranslations("panel.finance.extraIncome");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const canManage = useCanDoEverything();

  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0].value);
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  if (!authToken) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!authToken) return;

    const finalCategory = category === OTHER_CATEGORY ? customCategory.trim() : category;
    if (!finalCategory) {
      setFormError(t("errors.categoryRequired"));
      return;
    }
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setFormError(t("errors.amountPositive"));
      return;
    }

    setSaving(true);
    setFormError(null);
    setSavedMessage(null);
    try {
      const transactionId = await createTransaction(authToken, {
        direction: "Income",
        category: finalCategory,
        amount: numericAmount,
        description: description || null,
      });
      if (file) {
        // Best-effort: the income is already recorded, so a failed upload here
        // shouldn't read as if the whole entry failed.
        await uploadFileAttachment(authToken, file, { transactionId }).catch(() => {});
      }
      const option = INCOME_CATEGORIES.find((c) => c.value === category);
      const displayCategory =
        category === OTHER_CATEGORY || !option ? finalCategory : t(`categories.${option.key}`);
      setSavedMessage(t("saved", { category: displayCategory, amount: fmt.money(numericAmount) }));
      setAmount("");
      setDescription("");
      setFile(null);
      if (category === OTHER_CATEGORY) setCustomCategory("");
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel-page">
      <PageHeader title={t("title")}>
        {t("lead")}
      </PageHeader>

      {!canManage ? (
        <p className="panel-page-lead">
          {t("readOnly")}
        </p>
      ) : (
      <section className="panel-card">
        <h4>{t("sectionTitle")}</h4>
        <form onSubmit={handleSubmit}>
          {formError && <p className="form-error">{formError}</p>}
          {savedMessage && <p className="form-success">{savedMessage}</p>}
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="income-category">{t("category")}</label>
              <select id="income-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {INCOME_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {t(`categories.${c.key}`)}
                  </option>
                ))}
              </select>
            </div>
            {category === OTHER_CATEGORY && (
              <div className="form-field">
                <label htmlFor="income-custom-category">{t("categoryName")}</label>
                <input
                  id="income-custom-category"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder={t("customCategoryPlaceholder")}
                  required
                />
              </div>
            )}
          </div>
          <div className="form-field">
            <label htmlFor="income-amount">{t("amountLabel")}</label>
            <input
              id="income-amount"
              type="number"
              min={0.01}
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="income-notes">{t("notesOptional")}</label>
            <input id="income-notes" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="income-file">{t("docOptional")}</label>
            <input
              id="income-file"
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
              {saving ? tc("saving") : t("submit")}
            </button>
          </div>
        </form>
      </section>
      )}
    </div>
  );
}
