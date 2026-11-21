"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { callbackUrl, exchangeCodeForTokens, toTokenSet } from "../../lib/auth/client";
import { PKCE_VERIFIER_KEY, useAuth } from "../../lib/auth/AuthContext";

export default function CallbackPage() {
  const router = useRouter();
  const params = useParams<{ lang: string }>();
  const t = useTranslations("auth");
  // Use the server-provided config from AuthProvider: KEYCLOAK_URL/APP_URL
  // aren't NEXT_PUBLIC_, so importing config.ts here would fall back to the
  // localhost defaults in the browser bundle.
  const { completeLogin, config } = useAuth();
  const [error, setError] = useState<string | null>(null);
  // An authorization code can only be exchanged once — Keycloak rejects a
  // replay, and can even revoke the whole grant as a security precaution.
  // In development, React's Strict Mode deliberately runs this effect
  // twice, so without this guard the second run replays the same code and
  // silently kills the session a few minutes later. The ref survives that
  // simulated remount (unlike a plain variable), so it reliably makes the
  // exchange run exactly once.
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    const search = new URLSearchParams(window.location.search);
    const errorParam = search.get("error_description") ?? search.get("error");
    const code = search.get("code");

    // This effect drives a one-time redirect handshake with Keycloak, so
    // every branch below reports its outcome (success or failure) rather
    // than deriving state from props — there's nothing to compute during
    // render here.
    if (errorParam) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(errorParam);
      return;
    }
    if (!code) {
      setError(t("callbackNoCode"));
      return;
    }
    const codeVerifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
    if (!codeVerifier) {
      setError(t("callbackNoSession"));
      return;
    }
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);

    const locale = params.lang ?? "az";
    exchangeCodeForTokens(config, code, codeVerifier, callbackUrl(config, locale))
      .then((res) => {
        completeLogin(toTokenSet(res));
        router.replace("/panel");
      })
      .catch(() => setError(t("callbackExchangeFailed")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="auth-callback">
      <div className="auth-callback-card">
        {error ? (
          <>
            <h1>{t("loginFailed")}</h1>
            <p>{error}</p>
            <Link href="/">{t("backHome")}</Link>
          </>
        ) : (
          <>
            <h1>{t("signingIn")}</h1>
            <p>{t("pleaseWait")}</p>
          </>
        )}
      </div>
    </main>
  );
}
