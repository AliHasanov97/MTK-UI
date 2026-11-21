import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { APK_FILE_NAME } from "./apkPaths";

/**
 * Android tətbiqinin (APK) yeganə mənbəyi — **layihənin özündəki fayl**.
 *
 * Fayl: `public/apk/mtk-app.apk`
 * Versiya (istəyə bağlı): `public/apk/version.txt` (bir sətir) və ya `APK_VERSION` env.
 *
 * GitHub/API-yə heç bir müraciət yoxdur: yeni versiya buraxmaq üçün sadəcə
 * `public/apk/mtk-app.apk` faylını dəyişmək kifayətdir (istəsəniz
 * `version.txt`-i də yeniləyin) — deploydan sonra sayt avtomatik yeni faylı verir.
 */

const APK_DIR = join(process.cwd(), "public", "apk");
const APK_FILE = join(APK_DIR, APK_FILE_NAME);
const VERSION_FILE = join(APK_DIR, "version.txt");

/** Faylın brauzerdən açılan ünvanı (Next `public/`-i statik verir). */
const APK_STATIC_URL = `/apk/${APK_FILE_NAME}`;

export type LatestApk = {
  version: string;
  sizeBytes: number;
  publishedAt: string | null;
};

export type ApkFile = {
  /** Statik faylın ünvanı. */
  url: string;
  /** Faylın ölçüsü (bayt). */
  sizeBytes: number;
  /** Faylın son dəyişdirilmə vaxtı (ISO). */
  modifiedAt: string | null;
  /** `version.txt` və ya `APK_VERSION` varsa. */
  version: string;
};

/** Fayl haqqında məlumat. Fayl yoxdursa `null`. */
export function getApkFile(): ApkFile | null {
  let stat;
  try {
    stat = statSync(APK_FILE);
  } catch {
    return null;
  }

  if (!stat.isFile() || stat.size <= 0) return null;

  // Versiya parametri faylın dəyişmə vaxtından götürülür: yeni APK deploy
  // olunanda brauzer köhnə keşlənmiş faylı vermir.
  const modifiedAt = Number.isNaN(stat.mtimeMs) ? null : new Date(stat.mtimeMs).toISOString();
  const cacheBuster = Number.isNaN(stat.mtimeMs) ? "" : `?v=${Math.floor(stat.mtimeMs)}`;

  let version = process.env.APK_VERSION?.trim() ?? "";
  if (!version) {
    try {
      version = readFileSync(VERSION_FILE, "utf8").split(/\r?\n/)[0]?.trim() ?? "";
    } catch {
      /* version.txt yoxdur — versiya göstərilməyəcək */
    }
  }

  return {
    url: `${APK_STATIC_URL}${cacheBuster}`,
    sizeBytes: stat.size,
    modifiedAt,
    version,
  };
}

/**
 * UI üçün metadata. Fayl yoxdursa `null` — düymə səhifəsi xəta göstərir,
 * versiya sətri isə minimal Android versiyasına düşür.
 */
export async function getLatestApk(): Promise<LatestApk | null> {
  const file = getApkFile();
  if (!file) return null;

  return {
    version: file.version,
    sizeBytes: file.sizeBytes,
    publishedAt: file.modifiedAt,
  };
}
