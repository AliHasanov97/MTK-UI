"use client";

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { hasAnyRole, ROLES } from "../../../lib/auth/roleConstants";
import {
  getAppealById,
  addComment,
  updateAppealStatus,
  AppealStatus,
  appealPriorityClass,
  appealStatusClass,
  type AppealDetail,
} from "../../../lib/api/appeals";
import "../appeals.css";
import { EntityLink, entityHref, useOwnerIdsByUser } from "../../EntityLinks";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";

const ALL_STATUSES = Object.values(AppealStatus).filter((v): v is AppealStatus => typeof v === "number");

export function AppealDetailView({ appealId }: { appealId: string }) {
  const t = useTranslations("panel.appeals");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ denied: t("denied.detail"), parseJsonBody: true });
  const auth = useAuth();
  const [appeal, setAppeal] = useState<AppealDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [newStatus, setNewStatus] = useState<AppealStatus>(AppealStatus.Submitted);
  const [busy, setBusy] = useState(false);

  const isStaff = auth.status === "authenticated" && hasAnyRole(auth.user.roles, [ROLES.ADMIN, ROLES.BUILDING_MANAGER]);
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const submitterOwnerIds = useOwnerIdsByUser(accessToken ?? "", [appeal?.submitterId], isStaff);
  const submitterOwnerId = appeal ? submitterOwnerIds[appeal.submitterId] : null;

  const statusLabel = (value: number) => (t.has(`status.${value}`) ? t(`status.${value}`) : String(value));
  const categoryLabel = (value: number) => (t.has(`category.${value}`) ? t(`category.${value}`) : String(value));
  const priorityLabel = (value: number) => (t.has(`priority.${value}`) ? t(`priority.${value}`) : String(value));

  const load = useCallback(async () => {
    if (!accessToken) return;
    const data = await getAppealById(accessToken, appealId);
    setAppeal(data);
    setNewStatus(data.status);
  }, [accessToken, appealId]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    getAppealById(accessToken, appealId)
      .then((data) => {
        if (cancelled) return;
        setAppeal(data);
        setNewStatus(data.status);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, appealId]);

  if (auth.status !== "authenticated") return null;
  const token = auth.accessToken;

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      await action();
      await load();
      setNotice(success);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function sendComment(e: React.FormEvent) {
    e.preventDefault();
    const text = comment.trim();
    if (!text) return;
    setSending(true);
    setActionError(null);
    try {
      await addComment(token, appealId, text);
      setComment("");
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  const back = (
    <Link href="/panel/appeals" className="ap-back">
      {t("detail.back")}
    </Link>
  );

  if (error) {
    return (
      <div className="panel-page">
        {back}
        <div className="panel-denied">
          <h2>{t("detail.notOpened")}</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!appeal) {
    return (
      <div className="panel-page">
        {back}
        <p className="panel-page-lead">{t("detail.loading")}</p>
      </div>
    );
  }

  const closed = appeal.status === AppealStatus.Closed || appeal.status === AppealStatus.Rejected;

  return (
    <div className="panel-page">
      {back}

      <div className="ap-titlebar">
        <h1>{appeal.title}</h1>
        <span className={appealStatusClass(appeal.status)}>{statusLabel(appeal.status)}</span>
        <span className={appealPriorityClass(appeal.priority)}>{priorityLabel(appeal.priority)}</span>
      </div>
      <p className="panel-page-lead">
        {t("detail.sentBy", { name: appeal.submitterName ?? t("detail.unknownSubmitter"), date: fmt.dateTime(appeal.createdAt) })}
      </p>

      <div className="ap-layout">
        <div>
          <section className="ap-card">
            <h2>{t("detail.description")}</h2>
            <p className="ap-desc">{appeal.description}</p>
          </section>

          <section className="ap-card">
            <h2>{t("detail.conversation", { count: appeal.comments.length })}</h2>
            {appeal.comments.length === 0 ? (
              <p className="ap-none">{t("detail.noComments")}</p>
            ) : (
              <div className="ap-thread">
                {appeal.comments.map((c) => {
                  const fromSubmitter = c.userId === appeal.submitterId;
                  // Öz tərəfin mesajları sağda: sakin üçün sakinin, işçi üçün işçilərin yazdıqları.
                  const mine = isStaff ? !fromSubmitter : fromSubmitter;
                  return (
                    <div key={c.id} className={mine ? "ap-msg mine" : "ap-msg"}>
                      <div className="ap-msg-head">
                        <b>{c.userName}</b>
                        <span>{fromSubmitter ? t("detail.fromSubmitter") : t("detail.fromAdministration")}</span>
                        <span>{fmt.dateTime(c.createdAt)}</span>
                      </div>
                      <p>{c.text}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {closed ? (
              <p className="ap-none">{t("detail.closed")}</p>
            ) : (
              <form className="ap-compose" onSubmit={sendComment}>
                <textarea
                  aria-label={t("detail.commentAria")}
                  placeholder={t("detail.commentPlaceholder")}
                  maxLength={2000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendComment(e);
                  }}
                />
                <div className="form-actions">
                  <button type="submit" className="panel-btn panel-btn-primary" disabled={sending || !comment.trim()}>
                    {sending ? t("detail.sending") : t("detail.send")}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        <aside>
          <section className="ap-card">
            <h2>{t("detail.info")}</h2>
            <dl className="ap-meta">
              <div>
                <dt>{t("columns.category")}</dt>
                <dd>{categoryLabel(appeal.category)}</dd>
              </div>
              <div>
                <dt>{t("columns.submitter")}</dt>
                <dd>
                  <EntityLink href={submitterOwnerId ? entityHref.owner(submitterOwnerId) : null}>
                    {appeal.submitterName}
                  </EntityLink>
                </dd>
              </div>
              {appeal.assignedToName && (
                <div>
                  <dt>{t("detail.assignee")}</dt>
                  <dd>{appeal.assignedToName}</dd>
                </div>
              )}
              {(appeal.apartmentLabel || appeal.garageLabel) && (
                <div>
                  <dt>{t("detail.object")}</dt>
                  <dd>
                    {appeal.apartmentLabel
                      ? t("detail.apartment", { label: appeal.apartmentLabel })
                      : t("detail.garage", { label: appeal.garageLabel ?? "" })}
                  </dd>
                </div>
              )}
              {appeal.updatedAt && (
                <div>
                  <dt>{t("detail.updatedAt")}</dt>
                  <dd>{fmt.dateTime(appeal.updatedAt)}</dd>
                </div>
              )}
              {appeal.resolvedAt && (
                <div>
                  <dt>{t("detail.resolvedAt")}</dt>
                  <dd>{fmt.dateTime(appeal.resolvedAt)}</dd>
                </div>
              )}
              {appeal.closedAt && (
                <div>
                  <dt>{t("detail.closedAt")}</dt>
                  <dd>{fmt.dateTime(appeal.closedAt)}</dd>
                </div>
              )}
            </dl>
          </section>

          {isStaff && (
            <section className="ap-card ap-actions">
              <h2>{t("detail.manage")}</h2>

              <div className="form-field">
                <label htmlFor="ap-status">{t("columns.status")}</label>
                <select
                  id="ap-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(Number(e.target.value) as AppealStatus)}
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {statusLabel(s)}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="panel-btn panel-btn-primary"
                disabled={busy || newStatus === appeal.status}
                onClick={() => run(() => updateAppealStatus(token, appeal.id, newStatus), t("detail.statusChanged"))}
              >
                {t("detail.changeStatus")}
              </button>

              {actionError && <p className="form-error">{actionError}</p>}
              {notice && <p className="ap-ok">✓ {notice}</p>}
            </section>
          )}

          {!isStaff && actionError && <p className="form-error">{actionError}</p>}
        </aside>
      </div>
    </div>
  );
}
