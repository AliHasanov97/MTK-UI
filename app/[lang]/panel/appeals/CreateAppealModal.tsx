"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createAppeal, AppealCategory } from "../../lib/api/appeals";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { useAccessToken } from "../shared/hooks/useAccessToken";

const TITLE_MAX = 200;
const DESCRIPTION_MAX = 2000;
const CATEGORY_OPTIONS = Object.values(AppealCategory).filter((v): v is AppealCategory => typeof v === "number");
export function CreateAppealModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const t = useTranslations("panel.appeals");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ denied: t("denied.create"), parseJsonBody: true });
  const authToken = useAccessToken();
  const [category, setCategory] = useState<AppealCategory>(AppealCategory.Maintenance);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryLabel = (value: number) => (t.has(`category.${value}`) ? t(`category.${value}`) : String(value));

  if (!authToken) return null;
  const accessToken = authToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const id = await createAppeal(accessToken, { title: title.trim(), description: description.trim(), category });
      onCreated(id);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("create.title")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="ap-category">{t("create.category")}</label>
          <select id="ap-category" value={category} onChange={(e) => setCategory(Number(e.target.value) as AppealCategory)}>
            {CATEGORY_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {categoryLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="ap-title">{t("create.titleLabel")}</label>
          <input
            id="ap-title"
            required
            autoFocus
            maxLength={TITLE_MAX}
            placeholder={t("create.titlePlaceholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="ap-description">{t("create.description")}</label>
          <textarea
            id="ap-description"
            required
            rows={6}
            maxLength={DESCRIPTION_MAX}
            placeholder={t("create.descriptionPlaceholder")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <span className="ap-sub">
            {description.length}/{DESCRIPTION_MAX}
          </span>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose} disabled={saving}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving || !title.trim() || !description.trim()}>
            {saving ? t("create.submitting") : t("create.submit")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
