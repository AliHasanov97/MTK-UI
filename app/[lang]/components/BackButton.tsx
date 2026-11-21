"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

export function BackButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const t = useTranslations("common");
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        // Tarixçə yoxdursa (səhifə birbaşa açılıbsa) ana səhifəyə qayıt.
        if (window.history.length > 1) router.back();
        else router.push("/");
      }}
    >
      {children ?? t("back")}
    </button>
  );
}
