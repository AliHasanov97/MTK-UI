import type { Metadata } from "next";
import { headers } from "next/headers";
import { getCompanyName } from "./[lang]/lib/api/company";
import { STATUS_PAGE_CSS } from "./[lang]/components/statusPageStyles";
import "./[lang]/globals.css";

type Lang = "az" | "ru" | "kk" | "en";

/**
 * Qlobal 404. Kök layout `app/[lang]/layout.tsx` kimi dinamik seqmentdə olduğu
 * üçün uyğun gəlməyən URL Next-in layout-suz "error shell"-inə düşürdü — nə
 * `<html lang>`, nə də CSS olurdu. Bu fayl həmin halı tam HTML sənədi kimi
 * özü qurur (bax: next.config.ts → experimental.globalNotFound).
 *
 * Dil `proxy.ts`-in yazdığı `x-pathname` başlığından götürülür, çünki bu səhifə
 * layout və `NextIntlClientProvider` olmadan render olunur.
 */
const COPY: Record<
  Lang,
  {
    title: string;
    text: string;
    home: string;
    useful: string;
    links: Array<{ href: string; label: string }>;
  }
> = {
  az: {
    title: "Səhifə tapılmadı",
    text: "Axtardığınız səhifə mövcud deyil, silinib və ya ünvanı dəyişib. Ünvanı yoxlayın və ya ana səhifəyə qayıdın.",
    home: "Ana səhifəyə qayıt",
    useful: "Faydalı keçidlər",
    links: [
      { href: "/system", label: "Sistem" },
      { href: "/guides", label: "Təlimat" },
      { href: "/news", label: "Xəbərlər" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Əlaqə" },
    ],
  },
  ru: {
    title: "Страница не найдена",
    text: "Запрошенная страница не существует, удалена или её адрес изменился. Проверьте адрес или вернитесь на главную.",
    home: "Вернуться на главную",
    useful: "Полезные ссылки",
    links: [
      { href: "/system", label: "Система" },
      { href: "/guides", label: "Инструкция" },
      { href: "/news", label: "Новости" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Контакты" },
    ],
  },
  kk: {
    title: "Бет табылмады",
    text: "Сіз іздеген бет жоқ, жойылған немесе мекенжайы өзгерген. Мекенжайды тексеріңіз немесе басты бетке оралыңыз.",
    home: "Басты бетке оралу",
    useful: "Пайдалы сілтемелер",
    links: [
      { href: "/system", label: "Жүйе" },
      { href: "/guides", label: "Нұсқаулық" },
      { href: "/news", label: "Жаңалықтар" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Байланыс" },
    ],
  },
  en: {
    title: "Page not found",
    text: "The page you are looking for does not exist, has been deleted, or its address has changed. Check the address or return to the home page.",
    home: "Back to home",
    useful: "Useful links",
    links: [
      { href: "/system", label: "System" },
      { href: "/guides", label: "Guides" },
      { href: "/news", label: "News" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
    ],
  },
};

async function currentLang(): Promise<Lang> {
  const pathname = (await headers()).get("x-pathname") ?? "";
  const segment = pathname.split("/")[1];
  return segment === "ru" ? "ru" : segment === "kk" ? "kk" : segment === "en" ? "en" : "az";
}

export async function generateMetadata(): Promise<Metadata> {
  const t = COPY[await currentLang()];
  return { title: t.title, robots: { index: false, follow: false } };
}

/** Layout-dakı ilə eyni məntiq: rejimi səhifə çəkilməmişdən əvvəl qurur. */
const THEME_SCRIPT = `try{var c=document.cookie.match(/(?:^|;\\s*)theme=(light|dark)(?:;|$)/),t=c?c[1]:localStorage.getItem("theme");if(t==="light"||t==="dark"){localStorage.setItem("theme",t)}else{t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export default async function GlobalNotFound() {
  const lang = await currentLang();
  const t = COPY[lang];
  const brand = await getCompanyName().catch(() => "MTK");
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <style>{`${STATUS_PAGE_CSS}.gnf-brand{display:inline-block;margin-bottom:28px;font-size:20px;font-weight:800;letter-spacing:-.5px;color:inherit;text-decoration:none}`}</style>
      </head>
      <body>
        <main className="sp">
          <div className="sp-glow" aria-hidden="true" />
          <div className="sp-card">
            <div className="sp-brand">
              <a className="gnf-brand" href={`/${lang}`}>
                {brand}
              </a>
            </div>
            <div className="sp-code" aria-hidden="true">
              404
            </div>
            <h1>{t.title}</h1>
            <p className="sp-text">{t.text}</p>
            <div className="sp-actions">
              <a className="sp-btn sp-btn-primary" href={`/${lang}`}>
                {t.home}
              </a>
            </div>
            <nav className="sp-links" aria-label={t.useful}>
              <small>{t.useful}</small>
              <div>
                {t.links.map((link) => (
                  <a key={link.href} href={`/${lang}${link.href}`}>
                    {link.label}
                  </a>
                ))}
              </div>
            </nav>
          </div>
        </main>
      </body>
    </html>
  );
}
