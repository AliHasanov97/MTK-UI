"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ApiError } from "../../lib/api/client";
import { getCompany, upsertCompany, type CompanyResponse } from "../../lib/api/payments";
import { useIsAdmin } from "../../lib/auth/roles";
import "./company-profile.css";
import { useAccessToken } from "../shared/hooks/useAccessToken";
import { useErrorMessages } from "../shared/errors";

/** Backend-in {"code": "..."} cavabından maşın oxunaqlı kodu çıxarır. */
function apiErrorCode(err: unknown): string | undefined {
  if (err instanceof ApiError) {
    try {
      const body = JSON.parse(err.message) as { error?: string; code?: string };
      return body.code;
    } catch {
      /* mətn JSON deyil */
    }
  }
  return undefined;
}

export function CompanyProfileView() {
  const t = useTranslations("panel.administration");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({
    denied: t("errors.adminOnly"),
    parseJsonBody: true,
  });
  const authToken = useAccessToken();
  const canManage = useIsAdmin();
  const [loaded, setLoaded] = useState(false);
  // "Company.NotFound" — profil hələ qurulmayıb; bu, əsl xəta deyil, yaratma formasını göstərmək üçün siqnaldır.
  const [notFound, setNotFound] = useState(false);
  const [name, setName] = useState("");
  const [director, setDirector] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("info@mtk.az");
  const [phone, setPhone] = useState("");
  const [workHours, setWorkHours] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Profil əvvəlcə oxu rejimində açılır; "Redaktə et" ilə dəyişdirilir. Profil hələ yoxdursa birbaşa yaratma formasıdır.
  const [editing, setEditing] = useState(false);
  const [snapshot, setSnapshot] = useState({ name: "", director: "", address: "", email: "info@mtk.az", phone: "", workHours: "" });

  useEffect(() => {
    if (!authToken) return;
    getCompany(authToken)
      .then((c) => {
        setName(c.name);
        setDirector(c.director ?? "");
        setAddress(c.address);
        setEmail(c.email || "info@mtk.az");
        setPhone(c.phone ?? "");
        setWorkHours(c.workHours ?? "");
        setSnapshot({ name: c.name, director: c.director ?? "", address: c.address, email: c.email || "info@mtk.az", phone: c.phone ?? "", workHours: c.workHours ?? "" });
        setNotFound(false);
        setError(null);
      })
      .catch((err) => {
        if (apiErrorCode(err) === "Company.NotFound") {
          setNotFound(true);
          setError(null);
        } else {
          setError(errorMessage(err));
        }
      })
      .finally(() => setLoaded(true));
  }, [authToken, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;
  const isNew = notFound;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const updated: CompanyResponse = await upsertCompany(accessToken, {
        name: name.trim(),
        director: director.trim() || null,
        address: address.trim(),
        email: email.trim() || "info@mtk.az",
        phone: phone.trim() || null,
        workHours: workHours.trim() || null,
      });
      setName(updated.name);
      setDirector(updated.director ?? "");
      setAddress(updated.address);
      setEmail(updated.email || "info@mtk.az");
      setPhone(updated.phone ?? "");
      setWorkHours(updated.workHours ?? "");
      setSnapshot({ name: updated.name, director: updated.director ?? "", address: updated.address, email: updated.email || "info@mtk.az", phone: updated.phone ?? "", workHours: updated.workHours ?? "" });
      setNotFound(false);
      setSaved(true);
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // Həqiqi xəta (404/"not found" xaric) — formu göstərmədən bloklayırıq.
  const blockingError = !loaded ? null : error;
  // Yeni profil yaradılarkən redaktə rejimi həmişə açıqdır.
  const isEditing = canManage && (isNew || editing);

  function startEdit() {
    setSaved(false);
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setName(snapshot.name);
    setDirector(snapshot.director);
    setAddress(snapshot.address);
    setEmail(snapshot.email);
    setPhone(snapshot.phone);
    setWorkHours(snapshot.workHours);
    setError(null);
    setEditing(false);
  }

  return (
    <section className="company-card">
      <header className="company-head">
        <span className="company-avatar" aria-hidden="true">
          ⌂
        </span>
        <div>
          <h2>{t("profile.title")}</h2>
          <p>{t("profile.lead")}</p>
        </div>
      </header>

      {!loaded ? (
        <p className="company-state">{tc("loading")}</p>
      ) : blockingError && !canManage ? (
        <p className="form-error company-state">{blockingError}</p>
      ) : (
        <div className="company-body">
          {isNew && (
            <div className="company-notice">
              <strong>{t("notFound.title")}</strong>
              <span>{canManage ? t("notFound.manage") : t("notFound.contact")}</span>
            </div>
          )}

          {(canManage || !isNew) && (
            <>
              <form onSubmit={handleSubmit} className="company-form">
                {isEditing ? (
                  <>
                    <div className="form-field wide">
                      <label htmlFor="company-name">{t("fields.companyName")}</label>
                      <input
                        id="company-name"
                        required
                        autoFocus={!isNew}
                        maxLength={300}
                        placeholder={t("placeholders.name")}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="company-director">{t("fields.director")}</label>
                      <input
                        id="company-director"
                        maxLength={200}
                        placeholder={t("placeholders.director")}
                        value={director}
                        onChange={(e) => setDirector(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="company-address">{t("fields.address")}</label>
                      <input
                        id="company-address"
                        required
                        maxLength={500}
                        placeholder={t("placeholders.address")}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="company-email">{t("fields.email")}</label>
                      <input id="company-email" type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="form-field">
                      <label htmlFor="company-phone">{t("fields.phone")}</label>
                      <input id="company-phone" type="tel" maxLength={50} placeholder={t("placeholders.toBeAdded")} value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div className="form-field">
                      <label htmlFor="company-work-hours">{t("fields.workHours")}</label>
                      <input id="company-work-hours" maxLength={200} placeholder={t("placeholders.toBeAdded")} value={workHours} onChange={(e) => setWorkHours(e.target.value)} />
                    </div>
                  </>
                ) : (
                  <dl className="company-view wide">
                    <div className="wide">
                      <dt>{t("fields.companyName")}</dt>
                      <dd>{name || tc("emptyValue")}</dd>
                    </div>
                    <div>
                      <dt>{t("fields.director")}</dt>
                      <dd>{director || tc("emptyValue")}</dd>
                    </div>
                    <div>
                      <dt>{t("fields.address")}</dt>
                      <dd>{address || tc("emptyValue")}</dd>
                    </div>
                    <div>
                      <dt>{t("fields.email")}</dt>
                      <dd>{email || tc("emptyValue")}</dd>
                    </div>
                    <div>
                      <dt>{t("fields.phone")}</dt>
                      <dd>{phone || t("placeholders.toBeAdded")}</dd>
                    </div>
                    <div>
                      <dt>{t("fields.workHours")}</dt>
                      <dd>{workHours || t("placeholders.toBeAdded")}</dd>
                    </div>
                  </dl>
                )}

                {error && <p className="form-error wide">{error}</p>}

                {canManage && (
                  <div className="company-actions">
                    {saved && !isEditing && <span className="company-saved">{t("saved")}</span>}
                    {isEditing ? (
                      <>
                        {!isNew && (
                          <button type="button" className="panel-btn" onClick={cancelEdit} disabled={saving}>
                            {tc("cancel")}
                          </button>
                        )}
                        <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
                          {saving ? tc("saving") : isNew ? t("createProfile") : tc("save")}
                        </button>
                      </>
                    ) : (
                      <button type="button" className="panel-btn panel-btn-primary" onClick={startEdit}>
                        {tc("edit")}
                      </button>
                    )}
                  </div>
                )}
              </form>

              <aside className="company-preview" aria-label={t("preview.ariaLabel")}>
                <small>{t("preview.title")}</small>
                <div className="company-doc">
                  <strong>{name.trim() || t("fields.companyName")}</strong>
                  <span>{address.trim() || t("fields.address")}</span>
                  <hr />
                  <span className="company-doc-row">
                    {t("fields.director")}: <b>{director.trim() || tc("emptyValue")}</b>
                  </span>
                </div>
              </aside>
            </>
          )}
        </div>
      )}
    </section>
  );
}
