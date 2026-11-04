"use client";

import { useAuth } from "../../../lib/auth/AuthContext";

/**
 * Panel komponentləri üçün access token. `null` → istifadəçi hələ
 * autentifikasiya olunmayıb; səhifə adətən `if (!token) return null;` edir.
 *
 *   const token = useAccessToken();
 *   if (!token) return null;
 *
 * Bu hook `auth.status !== "authenticated"` yoxlamasının 186 surətini əvəz edir
 * (bax: KOD-TEKRARI.md, Faza 3).
 */
export function useAccessToken(): string | null {
  const auth = useAuth();
  return auth.status === "authenticated" ? auth.accessToken : null;
}
