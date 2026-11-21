"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  createArticle,
  deleteArticleFile,
  downloadArticleFile,
  formatFileSize,
  publishArticle,
  updateArticle,
  uploadArticleFile,
  type Article,
  type ArticleAttachment,
} from "../../lib/api/articles";
import { Modal } from "../Modal";
import { BBCodeEditor } from "../../components/BBCodeEditor";
import { useErrorMessages } from "../shared/errors";
import { useAccessToken } from "../shared/hooks/useAccessToken";

// Backend (ArticleConfiguration, AddFileAttachmentCommandHandler) limitləri
const TITLE_MAX = 500;
const SUMMARY_MAX = 1000;
const FILE_MAX_BYTES = 20 * 1024 * 1024;

type PendingFile = { file: File };

export function ArticleFormModal({
  article,
  onClose,
  onSaved,
}: {
  /** null — yeni xəbər */
  article: Article | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.news.form");
  const tLang = useTranslations("panel.news.languages");
  const tc = useTranslations("panel.common");
  const locale = useLocale();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const authToken = useAccessToken();
  const [language, setLanguage] = useState(article?.language ?? locale);
  const [title, setTitle] = useState(article?.title ?? "");
  const [summary, setSummary] = useState(article?.summary ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [existing, setExisting] = useState<ArticleAttachment[]>(article?.fileAttachments ?? []);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  // Xəbər yaradılıb, amma fayl yüklənməsi uğursuz olubsa, təkrar "saxla" yenisini yox, həmin xəbəri yeniləsin.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authToken) return null;
  const accessToken = authToken;
  const articleId = article?.id ?? createdId;
  const isNew = article === null;
  const valid = title.trim() && summary.trim() && content.trim();

  // Yaradılmış və ya faylı silinmiş olsa, siyahı köhnəlməsin deyə bağlananda yenilənir.
  const close = () => (dirty ? onSaved() : onClose());

  function pickFiles(list: FileList | null) {
    if (!list) return;
    const tooBig = Array.from(list).filter((f) => f.size > FILE_MAX_BYTES);
    const ok = Array.from(list).filter((f) => f.size <= FILE_MAX_BYTES);
    setError(tooBig.length ? t("tooBig", { name: tooBig[0].name }) : null);
    setPending((prev) => [...prev, ...ok.map((file) => ({ file }))]);
  }

  async function removeExisting(file: ArticleAttachment) {
    setBusyFileId(file.id);
    setError(null);
    try {
      await deleteArticleFile(accessToken, file.id);
      setExisting((prev) => prev.filter((f) => f.id !== file.id));
      setDirty(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyFileId(null);
      setConfirmDeleteId(null);
    }
  }

  async function download(file: ArticleAttachment) {
    setBusyFileId(file.id);
    setError(null);
    try {
      await downloadArticleFile(accessToken, file.id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyFileId(null);
    }
  }

  async function save(publish: boolean) {
    setSaving(true);
    setError(null);
    const input = {
      title: title.trim(),
      summary: summary.trim(),
      content: content.trim(),
      language,
      fileAttachmentIds: existing.map((f) => f.id),
    };

    try {
      let id = articleId;
      if (!id) {
        id = (await createArticle(accessToken, input)).id;
        setCreatedId(id);
        setDirty(true);
      } else {
        await updateArticle(accessToken, id, input);
      }

      // Fayllar xəbər yaradıldıqdan sonra bir-bir yüklənir; uğurlular siyahıdan çıxarılır.
      for (const item of pending) {
        try {
          const uploaded = await uploadArticleFile(accessToken, id, item.file);
          setExisting((prev) => [...prev, uploaded]);
          setPending((prev) => prev.filter((p) => p !== item));
          setDirty(true);
        } catch (err) {
          setError(t("uploadFailed", { name: item.file.name, error: errorMessage(err) }));
          setSaving(false);
          return;
        }
      }

      if (publish) await publishArticle(accessToken, id);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={isNew ? t("createTitle") : t("editTitle")} wide onClose={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
      >
        <div className="form-field">
          <label htmlFor="art-language">{t("language")}</label>
          <select id="art-language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="az">{tLang("az")}</option>
            <option value="ru">{tLang("ru")}</option>
            <option value="kk">{tLang("kk")}</option>
            <option value="en">{tLang("en")}</option>
          </select>
          <span className="ap-sub">{t("languageHint")}</span>
        </div>
        <div className="form-field">
          <label htmlFor="art-title">{t("title")}</label>
          <input id="art-title" required autoFocus maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="art-summary">{t("summary")}</label>
          <textarea
            id="art-summary"
            required
            rows={2}
            maxLength={SUMMARY_MAX}
            placeholder={t("summaryPlaceholder")}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <span className="ap-sub">
            {summary.length}/{SUMMARY_MAX}
          </span>
        </div>
        <div className="form-field">
          <label htmlFor="art-content">{t("content")}</label>
          <BBCodeEditor id="art-content" required rows={12} value={content} onChange={setContent} />
        </div>
        <p className="ap-sub">{t("imageHint")}</p>

        <div className="form-field">
          <label>{t("attachments")}</label>

          {existing.length > 0 && (
            <ul className="art-files">
              {existing.map((f) => (
                <li key={f.id}>
                  <span aria-hidden="true">📎</span>
                  <span className="art-file-name">{f.fileName}</span>
                  <span className="art-file-actions">
                    {confirmDeleteId === f.id ? (
                      <>
                        <span className="ap-sub">{t("deleteFileConfirm")}</span>
                        <button type="button" className="panel-btn panel-btn-sm art-danger" disabled={busyFileId === f.id} onClick={() => removeExisting(f)}>
                          {tc("yes")}
                        </button>
                        <button type="button" className="panel-btn panel-btn-sm" onClick={() => setConfirmDeleteId(null)}>
                          {tc("no")}
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="panel-btn panel-btn-sm" disabled={busyFileId === f.id} onClick={() => download(f)}>
                          {t("download")}
                        </button>
                        <button type="button" className="panel-btn panel-btn-sm art-danger" disabled={busyFileId === f.id} onClick={() => setConfirmDeleteId(f.id)}>
                          {tc("delete")}
                        </button>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {pending.length > 0 && (
            <ul className="art-files art-files-pending">
              {pending.map((p, i) => (
                <li key={`${p.file.name}-${i}`}>
                  <span aria-hidden="true">⬆</span>
                  <span className="art-file-name">{p.file.name}</span>
                  <span className="ap-sub">{formatFileSize(p.file.size)}</span>
                  <span className="art-file-actions">
                    <button type="button" className="panel-btn panel-btn-sm" disabled={saving} onClick={() => setPending((prev) => prev.filter((x) => x !== p))}>
                      {t("remove")}
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {existing.length === 0 && pending.length === 0 && <p className="art-files-empty">{t("noFiles")}</p>}

          <div className="art-file-add">
            <label className="panel-btn panel-btn-sm art-file-pick">
              {t("addFile")}
              <input
                type="file"
                multiple
                style={{ display: "none" }}
                disabled={saving}
                onChange={(e) => {
                  pickFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <span className="ap-sub">
            {isNew ? t("filesNoteNew") : t("filesNoteEdit")} {t("filesPublic")}
          </span>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={close} disabled={saving}>
            {dirty ? tc("close") : tc("cancel")}
          </button>
          {isNew && !createdId ? (
            <>
              <button type="submit" className="panel-btn" disabled={saving || !valid}>
                {t("saveDraft")}
              </button>
              <button type="button" className="panel-btn panel-btn-primary" disabled={saving || !valid} onClick={() => save(true)}>
                {saving ? tc("saving") : t("saveAndPublish")}
              </button>
            </>
          ) : (
            <button type="submit" className="panel-btn panel-btn-primary" disabled={saving || !valid}>
              {saving ? tc("saving") : tc("save")}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
