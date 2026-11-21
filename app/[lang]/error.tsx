"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { StatusPage } from "./components/StatusPage";
import { useCompanyName } from "./components/CompanyName";

/** Gözlənilməz icra xətası (500). Next.js bu versiyada bərpa üçün `retry` verir. */
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const name = useCompanyName();
  const t = useTranslations("error");
  const tCommon = useTranslations("common");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="500"
      brand={name}
      title={t("title")}
      text={t("text")}
      digest={error.digest}
      digestLabel={tCommon("errorCodeLabel")}
    >
      <button type="button" className="sp-btn sp-btn-primary" onClick={() => retry()}>
        {tCommon("retry")}
      </button>
      <Link href="/" className="sp-btn">
        {tCommon("home")}
      </Link>
    </StatusPage>
  );
}
