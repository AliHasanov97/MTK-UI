/**
 * Saytın ictimai ünvanı — canonical, sitemap, robots və OG URL-ləri üçün yeganə mənbə.
 *
 * `APP_URL` artıq auth redirect üçün istifadə olunur (bax: app/lib/auth/config.ts),
 * ona görə ayrıca env dəyişəni əlavə edilmir. İstehsalda bu dəyər public domen
 * olmalıdır (https://mtk.vahid.az).
 *
 * Default kimi istehsal domeni seçilib: env unudulsa belə canonical/OG URL-ləri
 * `localhost`-a düşməsin (bu, SEO baxımından ən pis ssenaridir).
 */
const RAW_SITE_URL = process.env.APP_URL ?? "https://mtk.vahid.az";

export const SITE_URL = RAW_SITE_URL.replace(/\/+$/, "");

export const absoluteUrl = (path = "/") => new URL(path, `${SITE_URL}/`).toString();

/**
 * Kök `<title>` üçün. Şirkət adı artıq "kooperativ" sözünü ehtiva edirsə
 * təkrar etmirik (məs. "Mənzil-Tikinti Kooperativi — İdarəetmə Sistemi").
 *
 * `locale` verilməzsə AZ mətni qaytarır (köhnə çağırışlar üçün); səhifələrdə
 * `messages.meta.*` açarları istifadə olunur — bax: app/[lang]/layout.tsx.
 */
export function siteTitle(name: string, locale: string = "az") {
  if (locale === "ru") {
    return /кооператив/i.test(name)
      ? `${name} — Система управления`
      : `${name} — Система управления жилищно-строительным кооперативом`;
  }
  if (locale === "kk") {
    return /кооператив/i.test(name)
      ? `${name} — Басқару жүйесі`
      : `${name} — Тұрғын үй-құрылыс кооперативін басқару жүйесі`;
  }
  if (locale === "en") {
    return /cooperative/i.test(name)
      ? `${name} — Management System`
      : `${name} — Housing Construction Cooperative Management System`;
  }
  return /kooperativ/i.test(name)
    ? `${name} — İdarəetmə Sistemi`
    : `${name} — Mənzil-Tikinti Kooperativi İdarəetmə Sistemi`;
}
