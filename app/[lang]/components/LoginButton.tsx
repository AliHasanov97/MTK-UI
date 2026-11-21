"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../lib/auth/AuthContext";

export function LoginButton({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const auth = useAuth();
  const t = useTranslations("auth");

  if (auth.status === "authenticated") {
    return (
      <Link className={className} href="/panel">
        {t("panel")} →
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      onClick={() => auth.login()}
      disabled={auth.status === "loading"}
    >
      {children}
    </button>
  );
}
