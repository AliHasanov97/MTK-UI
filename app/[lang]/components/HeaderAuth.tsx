"use client";

import { useTranslations } from "next-intl";
import { LoginIcon } from "./icons";
import { UserMenu } from "./UserMenu";
import { useAuth } from "../lib/auth/AuthContext";

export function HeaderAuth() {
  const auth = useAuth();
  const t = useTranslations("auth");

  if (auth.status === "authenticated") {
    return <UserMenu />;
  }

  return (
    <button
      type="button"
      className="header-cta"
      onClick={() => auth.login()}
      disabled={auth.status === "loading"}
    >
      <LoginIcon size={16} />
      {t("login")}
    </button>
  );
}
