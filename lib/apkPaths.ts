/**
 * APK ilə bağlı brauzerə açıq sabitlər.
 *
 * Bu fayl **client komponentlərində də** import olunur — ona görə burada
 * `node:fs`/`node:path` kimi server-only heç nə olmamalıdır.
 * Server tərəfli məntiq: `lib/apkRelease.ts`.
 */

/** İstifadəçinin gördüyü daxili yollar (xarici ünvan heç vaxt görünmür). */
export const APK_DOWNLOAD_PATH = "/api/apk";
export const APK_LATEST_PATH = "/api/apk/latest";

/** Tətbiqin minimal Android versiyası (app/build.gradle.kts → minSdk = 26). */
export const APK_MIN_ANDROID = "Android 8.0";

/** Endirmə faylının adı (server `Content-Disposition` ilə verir). */
export const APK_FILE_NAME = "mtk-app.apk";
