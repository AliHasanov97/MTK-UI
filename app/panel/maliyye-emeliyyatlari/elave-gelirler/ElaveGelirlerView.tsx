"use client";

import { useState } from "react";
import { useCanDoEverything } from "../../../lib/auth/roles";
import { createTransaction } from "../../../lib/api/payments";
import { uploadFileAttachment } from "../../../lib/api/fileAttachments";
import { errorMessage } from "../../shared/errors";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { PageHeader } from "../../shared/ui/PageHeader";

// Resident apartment/garage charges already post income automatically through
// the payment flow (Ödənişlərin daxil edilməsi) — this list is for income that
// has nothing to do with a charge: common-area rental, fines, interest, etc.
const INCOME_CATEGORIES = [
  "Ümumi sahələrin icarəsi",
  "Avtodayanacaq (qonaq) haqqı",
  "Reklam / antena yerləşdirilməsi",
  "Cərimə",
  "Bank faizi",
  "Sponsorluq / ianə",
  "Satılan materialın dəyəri",
  "Digər",
] as const;

const OTHER_CATEGORY = "Digər";
export function ElaveGelirlerView() {
  const authToken = useAccessToken();
  const canManage = useCanDoEverything();

  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0]);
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
      setFormError("Kateqoriya tələb olunur.");
      return;
    }
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setFormError("Məbləğ 0-dan böyük olmalıdır.");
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
      setSavedMessage(`${finalCategory} — ${numericAmount.toFixed(2)} ₼ qeydə alındı.`);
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
      <PageHeader title="Əlavə gəlirlərin daxil edilməsi">
        Sakinlərin mənzil/qaraj haqqı ödənişləri avtomatik qeydə alınır (Ödənişlərin daxil edilməsi
        bölməsi). Bununla əlaqəsi olmayan əlavə gəlirlər (icarə, cərimə, faiz və s.) burada qeydə
        alınır. Qeydə alınmış gəlirləri Tranzaksiyalar bölməsində görə bilərsiniz.
      </PageHeader>

      {!canManage ? (
        <p className="panel-page-lead">
          Bu səhifədə yalnız yeni gəlir daxil etmək mümkündür, baxış üçün heç nə yoxdur — qeydə alınmış gəlirlər
          Tranzaksiyalar bölməsində görünür.
        </p>
      ) : (
      <section className="panel-card">
        <h4>Yeni gəlir</h4>
        <form onSubmit={handleSubmit}>
          {formError && <p className="form-error">{formError}</p>}
          {savedMessage && <p className="form-success">{savedMessage}</p>}
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="income-category">Kateqoriya</label>
              <select id="income-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {INCOME_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {category === OTHER_CATEGORY && (
              <div className="form-field">
                <label htmlFor="income-custom-category">Kateqoriya adı</label>
                <input
                  id="income-custom-category"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="məs. Dam üzərində avadanlıq icarəsi"
                  required
                />
              </div>
            )}
          </div>
          <div className="form-field">
            <label htmlFor="income-amount">Məbləğ (₼)</label>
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
            <label htmlFor="income-notes">Qeyd (istəyə bağlı)</label>
            <input id="income-notes" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="income-file">Sənəd (istəyə bağlı)</label>
            <input
              id="income-file"
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
              {saving ? "Saxlanılır…" : "Gəliri qeyd et"}
            </button>
          </div>
        </form>
      </section>
      )}
    </div>
  );
}
