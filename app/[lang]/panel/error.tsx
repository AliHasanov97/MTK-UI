"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

/** Panel səhifəsində xəta: yan menyu və yuxarı zolaq qalır, yalnız məzmun sahəsi xəta kartı ilə əvəz olunur. */
export default function PanelError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations("panel.errors");
  const tCommon = useTranslations("common");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="panel-page">
      <div className="panel-denied">
        <h2>{t("pageTitle")}</h2>
        <p>{t("pageText")}</p>
        {error.digest && (
          <p style={{ margin: "8px 0 0", fontSize: 12, opacity: 0.7 }}>
            {t("errorCode", { code: error.digest })}
          </p>
        )}
        <div style={{ marginTop: 16 }}>
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => retry()}>
            {tCommon("retry")}
          </button>
        </div>
      </div>
    </div>
  );
}
