"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  APPLICATION_ATTACHMENT_FK,
  APPLICATION_KINDS,
  DELETABLE_ORDERS,
  ORDER_ATTACHMENT_FK,
  ORDER_FOR_APPLICATION,
  ORDER_KINDS,
  convertApplication,
  deleteApplication,
  deleteOrder,
  downloadApplicationPdf,
  downloadOrderPdf,
  getApplicationDetail,
  getOrderDetail,
  searchLaborCodeCases,
  type ApplicationKind,
  type DocumentDetail,
  type LaborCodeCase,
  type OrderKind,
} from "../../lib/api/hr";
import { Modal } from "../Modal";
import { ConvertJobApplicationModal } from "./ConvertJobApplicationModal";
import { HrSignedDocuments } from "./HrSignedDocuments";
import { useConfirm } from "../../components/ConfirmDialog";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";

export type DocTarget =
  | { type: "application"; kind: ApplicationKind; id: string }
  | { type: "order"; kind: OrderKind; id: string };

/** Detalda göstərilən sahələr — açar həm də `panel.hr.documents.detail.fields.*` mesaj açarıdır. */
const FIELD_KEYS = new Set([
  "employee",
  "currentJob",
  "newJob",
  "job",
  "jobApplication",
  "laborCodeCase",
  "orderExecutionSupervisor",
  "startDate",
  "endDate",
  "setDate",
  "returnDate",
  "returnToWorkDate",
  "unusedDaysReturned",
  "requestedDays",
  "totalRequestedDays",
  "vacationDays",
  "compensatedDays",
  "workYearStart",
  "workYearEnd",
  "notes",
  "reason",
  "currentEmploymentType",
  "newEmploymentType",
  "bonusQuantity",
  "salaryMonth",
  "salaryYear",
  "district",
  "judgementNo",
  "judgementDate",
  "percentageSalary",
  "stateFee",
  "creditor",
  "debt",
  "totalPaid",
  "remainingDebt",
  "disciplinaryType",
  "name",
  "surname",
  "fathersName",
  "gender",
  "telephone",
  "homeTelephoneNumber",
  "address",
  "createdBy",
  "createdAt",
  "updatedAt",
]);

const WIDE_KEYS = new Set(["notes", "reason", "address", "laborCodeCase"]);
// Başlıqda göstərilən və ya texniki sahələr (siyahıda təkrar göstərilmir)
const HIDDEN_KEYS = new Set(["id", "applicationNumber", "orderNumber", "status", "createdAt", "updatedAt", "createdBy"]);

const MONEY_KEYS = new Set(["bonusQuantity", "stateFee", "debt", "totalPaid", "remainingDebt"]);
const DAY_KEYS = new Set(["requestedDays", "totalRequestedDays", "vacationDays", "compensatedDays"]);

/** Ərizənin əlaqəli əmrini göstərən sahə (order, vacationOrder, orderForChangeOfPosition …); nəzarətçi əmr sahəsi deyil. */
const isOrderRefKey = (k: string) => /order/i.test(k) && !/supervisor/i.test(k);
const key_has_label = (k: string) => FIELD_KEYS.has(k);

const isRef = (v: unknown): v is { id: string; name: string } =>
  typeof v === "object" && v !== null && "id" in v && "name" in v;

type Related = { target: DocTarget; label: string };

/** Müqavilənin əsası: maddə və bənd başlıqda, bəndin tam mətni altında. */
function LaborCaseBlock({ accessToken, caseId, fallback }: { accessToken: string; caseId: string; fallback: string }) {
  const t = useTranslations("panel.hr.documents.detail.laborCase");
  const [info, setInfo] = useState<{ item: LaborCodeCase; article?: LaborCodeCase } | null>(null);

  useEffect(() => {
    searchLaborCodeCases(accessToken, { pageSize: 100 })
      .then((res) => {
        const item = res.data.find((c) => c.id === caseId);
        if (item) setInfo({ item, article: res.data.find((c) => c.id === item.parentId) });
      })
      .catch(() => {
        /* əlavə məlumat; alınmazsa sadə mətn göstərilir */
      });
  }, [accessToken, caseId]);

  if (!info) return <span className="hr-kv-value">{fallback}</span>;
  return (
    <div className="lc-detail">
      <div className="lc-detail-head">
        <span className="lc-badge">{info.item.code})</span>
        <strong>
          {info.article
            ? t("withArticle", { article: info.article.code, clause: info.item.code })
            : t("withoutArticle", { clause: info.item.code })}
        </strong>
      </div>
      {info.article && <span className="lc-detail-article">{info.article.name}</span>}
      <p className="lc-detail-text">{info.item.name}</p>
    </div>
  );
}

/** Ərizə / əmrin bütün məlumatı, sənəd (PDF) yükləmə və əlaqəli əməliyyatlar (əmrə çevir, sil, əlaqəli sənədə keç). */
export function DocumentDetailModal({
  accessToken,
  target,
  onClose,
  onChanged,
}: {
  accessToken: string;
  target: DocTarget;
  onClose: () => void;
  /** Siyahının yenilənməsi üçün (status, silmə, əmrə çevirmə) */
  onChanged: () => void;
}) {
  const t = useTranslations("panel.hr.documents.detail");
  const te = useTranslations("panel.hr.enums");
  const tKind = useTranslations("panel.hr.forms");
  const tc = useTranslations("panel.common");
  const th = useTranslations("panel.hr.common");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const fmt = usePanelFormat();
  const [stack, setStack] = useState<DocTarget[]>([target]);
  const current = stack[stack.length - 1];
  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<"pdf" | "convert" | "delete" | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [converting, setConverting] = useState(false);
  const [convertCases, setConvertCases] = useState<LaborCodeCase[] | null>(null);
  const [signedCount, setSignedCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const request =
      current.type === "application"
        ? getApplicationDetail(accessToken, current.kind, current.id)
        : getOrderDetail(accessToken, current.kind, current.id);
    request
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, current, reloadKey, errorMessage]);

  function open(next: DocTarget) {
    setSignedCount(null);
    setDetail(null);
    setError(null);
    setNotice(null);
    setStack((s) => [...s, next]);
  }

  function back() {
    setSignedCount(null);
    setDetail(null);
    setError(null);
    setNotice(null);
    setStack((s) => s.slice(0, -1));
  }

  const isApplication = current.type === "application";
  const kindLabel = isApplication
    ? tKind(`applicationKinds.${current.kind}`)
    : tKind(`orderKinds.${current.kind}`);
  const number = detail ? (isApplication ? detail.applicationNumber : detail.orderNumber) : null;
  const status = detail && typeof detail.status === "string" ? detail.status : null;
  const pending = isApplication && status === "PendingApproval";
  // İmzalanmış nüsxə yüklənibsə, sənədi yenidən generasiya etməyə ehtiyac yoxdur
  const hasSigned = (signedCount ?? 0) > 0;
  const canPdf = !hasSigned && (isApplication || ORDER_KINDS[current.kind as OrderKind].pdf);
  const canDelete = isApplication ? pending : DELETABLE_ORDERS.includes(current.kind as OrderKind);

  const enumText = (key: string, value: string) => (te.has(`${key}.${value}`) ? te(`${key}.${value}`) : value);

  const formatValue = (key: string, value: unknown): string => {
    if (isRef(value)) return value.name;
    if (typeof value === "string") {
      if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
        return key === "createdAt" || key === "updatedAt" ? fmt.dateTime(value) : fmt.date(value);
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return fmt.date(value);
      return enumText("text", value);
    }
    if (typeof value === "number") {
      if (MONEY_KEYS.has(key)) return fmt.money(value);
      if (key === "percentageSalary") return t("percentValue", { value: fmt.quantity(value) });
      if (key === "salaryMonth") return te.has(`months.${value}`) ? te(`months.${value}`) : String(value);
      if (key === "disciplinaryType") {
        return te.has(`disciplinaryTypes.${value}`) ? te(`disciplinaryTypes.${value}`) : String(value);
      }
      if (DAY_KEYS.has(key)) return t("daysCount", { count: value });
      return String(value);
    }
    return String(value);
  };

  // Əlaqəli sənədlər
  const related: Related[] = [];
  if (detail) {
    if (current.type === "application") {
      const orderRef = Object.entries(detail).find(([k, v]) => isOrderRefKey(k) && isRef(v));
      if (orderRef) {
        related.push({
          target: { type: "order", kind: ORDER_FOR_APPLICATION[current.kind], id: (orderRef[1] as { id: string }).id },
          label: t("related.orderNumber", { number: (orderRef[1] as { name: string }).name }),
        });
      }
    } else {
      const appKind = (Object.keys(ORDER_FOR_APPLICATION) as ApplicationKind[]).find(
        (k) => ORDER_FOR_APPLICATION[k] === current.kind,
      );
      const refValue =
        (isRef(detail.application) && detail.application) ||
        (isRef(detail.jobApplication) && detail.jobApplication) ||
        null;
      const idValue =
        refValue?.id ??
        (Object.entries(detail).find(([k, v]) => /application.*id$/i.test(k) && typeof v === "string")?.[1] as
          | string
          | undefined);
      if (appKind && idValue) {
        related.push({
          target: { type: "application", kind: appKind, id: idValue },
          label: refValue
            ? t("related.applicationNumber", { number: refValue.name })
            : t("related.application"),
        });
      }
    }
  }

  const fields = detail
    ? Object.entries(detail).filter(
        ([k, v]) =>
          !HIDDEN_KEYS.has(k) &&
          v !== null &&
          v !== undefined &&
          v !== "" &&
          !(typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(v)) &&
          !(isRef(v) && (isOrderRefKey(k) || k === "application" || k === "jobApplication")) &&
          // Etiketi olmayan (texniki) sahələr istifadəçiyə göstərilmir
          key_has_label(k),
      )
    : [];

  async function handlePdf() {
    setBusy("pdf");
    setError(null);
    try {
      if (current.type === "application") await downloadApplicationPdf(accessToken, current.kind, current.id);
      else await downloadOrderPdf(accessToken, current.kind, current.id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function afterConvert() {
    setConverting(false);
    setNotice(t("convertedNotice"));
    setReloadKey((k) => k + 1);
    onChanged();
  }

  async function handleConvert() {
    if (current.type !== "application") return;
    if (current.kind === "JobApplication") {
      setBusy("convert");
      setError(null);
      try {
        let cases = convertCases;
        if (!cases) {
          const res = await searchLaborCodeCases(accessToken, { pageSize: 100 });
          cases = res.data;
          setConvertCases(cases);
        }
        setConverting(true);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setBusy(null);
      }
      return;
    }
    setBusy("convert");
    setError(null);
    try {
      await convertApplication(accessToken, current.kind, current.id);
      await afterConvert();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    const what = isApplication ? t("application") : t("order");
    if (
      !(await confirm({
        message: number != null ? t("deleteConfirm", { what, number: String(number) }) : t("deleteConfirmNoNumber", { what }),
        tone: "danger",
        title: th("confirmDeleteTitle"),
        confirmLabel: tc("delete"),
        cancelLabel: tc("cancel"),
      }))
    )
      return;
    setBusy("delete");
    setError(null);
    try {
      if (current.type === "application") await deleteApplication(accessToken, current.kind, current.id);
      else await deleteOrder(accessToken, current.kind, current.id);
      onChanged();
      if (stack.length > 1) back();
      else onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const title =
    number != null
      ? t("titleWithNumber", { kind: isApplication ? t("application") : t("order"), number: String(number), type: kindLabel })
      : t("title", { kind: isApplication ? t("application") : t("order"), type: kindLabel });

  return (
    <>
      {!converting && (
      <Modal title={title} wide onClose={onClose}>
        {stack.length > 1 && (
          <button type="button" className="panel-btn panel-btn-sm" style={{ marginBottom: 12 }} onClick={back}>
            {t("back")}
          </button>
        )}

        {error && <p className="form-error">{error}</p>}
        {notice && <p className="cal-notice">{notice}</p>}

        {!detail ? (
          !error && <p className="panel-page-lead">{tc("loading")}</p>
        ) : (
          <>
            <div className="doc-head">
              <span className="doc-kind">{kindLabel}</span>
              {isApplication && (
                <span className={`panel-role-tag ${pending ? "panel-role-tag-warn" : "panel-role-tag-good"}`}>
                  {enumText("applicationStatus", pending ? "PendingApproval" : (status ?? "ConvertedToOrder"))}
                </span>
              )}
              <span className="doc-meta">
                {typeof detail.createdAt === "string" && fmt.dateTime(detail.createdAt)}
                {isRef(detail.createdBy) && ` · ${detail.createdBy.name}`}
              </span>
            </div>

            <div className="hr-kv">
              {fields.map(([key, value]) => (
                <div key={key} className={`hr-kv-item ${WIDE_KEYS.has(key) ? "hr-kv-item-wide" : ""}`}>
                  <span className="hr-kv-label">{t(`fields.${key}`)}</span>
                  {key === "laborCodeCase" && isRef(value) ? (
                    <LaborCaseBlock accessToken={accessToken} caseId={value.id} fallback={formatValue(key, value)} />
                  ) : (
                    <span className="hr-kv-value">{formatValue(key, value)}</span>
                  )}
                </div>
              ))}
              {fields.length === 0 && <p className="panel-page-lead">{t("noData")}</p>}
            </div>


            {related.length > 0 && (
              <div className="doc-related">
                <span className="hr-kv-label">{t("relatedDocument")}</span>
                {related.map((r) => (
                  <button key={r.label} type="button" className="panel-btn panel-btn-sm" onClick={() => open(r.target)}>
                    {r.label} →
                  </button>
                ))}
              </div>
            )}

            <HrSignedDocuments
              key={`${current.type}-${current.id}`}
              accessToken={accessToken}
              fkColumn={current.type === "application" ? APPLICATION_ATTACHMENT_FK[current.kind] : ORDER_ATTACHMENT_FK[current.kind]}
              recordId={current.id}
              onCountChange={setSignedCount}
            />

            <div className="doc-actions">
              {canDelete && (
                <button
                  type="button"
                  className="panel-btn panel-btn-danger doc-actions-left"
                  disabled={busy !== null}
                  onClick={handleDelete}
                >
                  {busy === "delete" ? t("deleting") : t("delete")}
                </button>
              )}
              {pending && (
                <button type="button" className="panel-btn" disabled={busy !== null} onClick={handleConvert}>
                  {busy === "convert"
                    ? current.kind === "JobApplication"
                      ? t("preparing")
                      : t("converting")
                    : t("convert")}
                </button>
              )}
              {canPdf && (
                <button type="button" className="panel-btn panel-btn-primary" disabled={busy !== null} onClick={handlePdf}>
                  {busy === "pdf" ? t("preparing") : t("downloadPdf")}
                </button>
              )}
            </div>
          </>
        )}
      </Modal>
      )}

      {converting && current.type === "application" && current.kind === "JobApplication" && detail && (
        <ConvertJobApplicationModal
          accessToken={accessToken}
          applicationId={current.id}
          applicantName={`${detail.surname ?? ""} ${detail.name ?? ""}`.trim() || t("candidate")}
          data={convertCases ?? []}
          onClose={() => setConverting(false)}
          onConverted={afterConvert}
        />
      )}
    </>
  );
}
