import { defineRouting } from "next-intl/routing";

/**
 * Dəstəklənən dillər. Yeni dil əlavə etmək üçün:
 * 1) bu siyahıya kodunu yaz, 2) `messages/<kod>.json` faylını yarat,
 * 3) `i18n/messages.ts` avtomatik yoxlayacaq (tip uyğunsuzluğu = build xətası).
 */
export const routing = defineRouting({
  locales: ["az", "ru", "kk", "en"],
  defaultLocale: "az",
  // Həmişə prefiks: /az/..., /ru/... — panel də daxil.
  localePrefix: "always",
  // Brauzerin Accept-Language başlığı ilə ilk yönləndirmə (cookie yadda saxlanılır).
  localeDetection: true,
  // `hreflang`-i metadata ilə veririk; Link başlığı hər cavaba əlavə olunmasın.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
