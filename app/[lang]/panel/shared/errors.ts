"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { ApiError } from "../../lib/api/client";

/**
 * Panel üzrə yeganə xəta mətninin mənbəyi. Səhifələrdə `function errorMessage`
 * yazmaq əvəzinə `useErrorMessages()` hook-u istifadə olunur — mətnlər
 * `panel.errors.*` açarından cari dildə gəlir (bax: KOD-TEKRARI.md, Faza 1).
 */
export type ErrorMessageOptions = {
  /** 401/403 üçün mətn. */
  denied?: string;
  /** 404 üçün xüsusi mətn (verilməzsə ümumi backend xətası göstərilir). */
  notFound?: string;
  /** Backend-ə ümumiyyətlə qoşulmaq mümkün olmadıqda göstərilən mətn. */
  connection?: string;
  /** Cavab gövdəsindəki `{ error }` / `{ message }` mətnini göstər (HR, müraciətlər). */
  parseJsonBody?: boolean;
  /** `${prefix} (${status}): ${message}` — default "Backend xətası". */
  statusPrefix?: string;
};

export function errorMessage(err: unknown, options: ErrorMessageOptions = {}): string {
  const {
    denied = "Bu əməliyyat üçün icazəniz yoxdur.",
    notFound,
    connection = "Backend-ə qoşulmaq mümkün olmadı.",
    parseJsonBody = false,
    statusPrefix = "Backend xətası",
  } = options;

  if (err instanceof ApiError) {
    if (err.status === 401 || err.status === 403) return denied;
    if (err.status === 404 && notFound) return notFound;

    if (parseJsonBody) {
      try {
        const body = JSON.parse(err.message) as { error?: string; message?: string };
        const text = body.error ?? body.message;
        if (text) return text;
      } catch {
        /* mətn JSON deyil — aşağıdaki ümumi mətn göstərilir */
      }
    }

    return `${statusPrefix} (${err.status}): ${err.message}`;
  }

  return connection;
}

/**
 * Cari dildə xəta mətni qaytaran funksiya:
 *
 *   const errorMessage = useErrorMessages();
 *   const errorMessage = useErrorMessages({ parseJsonBody: true });
 */
export function useErrorMessages(options: ErrorMessageOptions = {}) {
  const t = useTranslations("panel.errors");
  const { denied, notFound, connection, parseJsonBody, statusPrefix } = options;

  return useCallback(
    (err: unknown) =>
      errorMessage(err, {
        denied: denied ?? t("denied"),
        notFound,
        connection: connection ?? t("connection"),
        parseJsonBody,
        statusPrefix: statusPrefix ?? t("backend"),
      }),
    [t, denied, notFound, connection, parseJsonBody, statusPrefix],
  );
}

/**
 * @deprecated `useErrorMessages()` istifadə edin — bu variant mətnləri
 * tərcümə etmir, yalnız köhnə çağırışlar üçün saxlanılır.
 */
export function createErrorMessages(options: ErrorMessageOptions) {
  return (err: unknown) => errorMessage(err, options);
}
