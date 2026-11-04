import { ApiError } from "../../lib/api/client";

/**
 * Panel üzrə yeganə xəta mətninin mənbəyi. Səhifələrdə `function errorMessage`
 * yazmaq əvəzinə buradan import olunur (və ya `createErrorMessages` ilə
 * səhifəyə xas mətnlər verilir) — bax: KOD-TEKRARI.md, Faza 1.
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
 * Səhifəyə xas mətnlərlə `errorMessage` surəti. Səhifədə məntiq yox, yalnız
 * mətn fərqlənəndə istifadə olunur:
 *
 *   const errorMessage = createErrorMessages({ denied: "Giriş rədd edildi (401/403)." });
 */
export function createErrorMessages(options: ErrorMessageOptions) {
  return (err: unknown) => errorMessage(err, options);
}
