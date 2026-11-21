import { apiConfig } from "./config";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Backend `{ error, code }` cavabındakı sabit kod (varsa) — i18n xəritəsi üçün. */
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Backend-ə cari interfeys dilini bildirir. Backend hələ lokalizasiyanı
 * dəstəkləmir (bax: I18N-PLAN.md, Əlavə A) — başlıq indidən göndərilir ki,
 * backend mərhələsinə keçəndə frontend-də əlavə iş qalmasın.
 */
export function apiLocale(): string {
  if (typeof document === "undefined") return "az";
  return document.documentElement.lang || "az";
}

function localeHeaders(): Record<string, string> {
  return { "Accept-Language": apiLocale() };
}

function toApiError(status: number, body: string, statusText: string): ApiError {
  const text = body || statusText;
  let code: string | undefined;
  try {
    const parsed = JSON.parse(body) as { code?: string; errorCode?: string };
    code = parsed.code ?? parsed.errorCode;
  } catch {
    /* gövdə JSON deyil — kod yoxdur */
  }
  return new ApiError(status, text, code);
}

export async function apiFetch<T>(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<T> {
  const url = new URL(path, apiConfig.baseUrl);
  const res = await fetch(url, {
    ...init,
    headers: {
      ...localeHeaders(),
      ...init?.headers,
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw toApiError(res.status, body, res.statusText);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

// "filename=\"X\"" or "filename=X" (quotes optional per RFC 6266) — the backend's
// File(...) result always sets this, so a missing header is treated as a bug
// upstream, not a case to silently paper over with a made-up name.
function fileNameFromContentDisposition(header: string | null): string {
  const match = header?.match(/filename="?([^";]+)"?/i);
  if (!match) {
    throw new Error("Server cavabında fayl adı (Content-Disposition) yoxdur.");
  }
  return match[1];
}

/**
 * For binary (PDF/Excel/Word) export endpoints — same auth header as apiFetch, but
 * reads a Blob instead of parsing JSON, and takes the filename the backend already
 * chose (via its File(...) result) rather than inventing one client-side.
 */
export async function apiFetchFile(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<{ blob: Blob; fileName: string }> {
  const url = new URL(path, apiConfig.baseUrl);
  const res = await fetch(url, {
    ...init,
    headers: {
      ...localeHeaders(),
      ...init?.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw toApiError(res.status, body, res.statusText);
  }

  const blob = await res.blob();
  const fileName = fileNameFromContentDisposition(res.headers.get("Content-Disposition"));
  return { blob, fileName };
}

/**
 * For multipart file-upload endpoints ([FromForm] on the backend) — same auth header
 * as apiFetch, but takes a FormData body and deliberately does NOT set Content-Type:
 * the browser fills in `multipart/form-data; boundary=...` itself, and overriding it
 * (as apiFetch's JSON default would) breaks the backend's form binding.
 */
export async function apiUploadFile<T>(
  path: string,
  accessToken: string,
  formData: FormData,
): Promise<T> {
  const url = new URL(path, apiConfig.baseUrl);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...localeHeaders(),
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw toApiError(res.status, body, res.statusText);
  }

  return (await res.json()) as T;
}

/** Triggers the browser's native "save file" flow for an already-fetched Blob. */
export function saveBlobAsFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
