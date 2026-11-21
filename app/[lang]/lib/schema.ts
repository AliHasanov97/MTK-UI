import { absoluteUrl } from "@/lib/site";

/**
 * schema.org (JSON-LD) qurucuları. Bütün URL-lər `absoluteUrl` ilə absolutlaşır —
 * struktur datada relativ URL olmaz.
 *
 * Bax: SEO.md, Mərhələ 3.
 */

type CompanyContact = {
  email: string;
  phone: string | null;
  address: string;
  workHours: string | null;
};

/** Backend-də doldurulmamış sahələr (`"Əlavə olunacaq"`) struktur data-ya düşməməlidir. */
const isPlaceholder = (value?: string | null) => !value || /əlavə olunacaq/i.test(value);

export function organizationSchema(name: string, contact: CompanyContact) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": absoluteUrl("/#organization"),
    name,
    url: absoluteUrl("/"),
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/logo.png"),
      width: 186,
      height: 106,
    },
    ...(contact.email ? { email: contact.email } : {}),
    ...(isPlaceholder(contact.phone) ? {} : { telephone: contact.phone }),
    ...(isPlaceholder(contact.address)
      ? {}
      : {
          address: {
            "@type": "PostalAddress",
            streetAddress: contact.address,
            addressCountry: "AZ",
          },
        }),
    ...(contact.email
      ? {
          contactPoint: [
            {
              "@type": "ContactPoint",
              contactType: "customer support",
              email: contact.email,
              ...(isPlaceholder(contact.phone) ? {} : { telephone: contact.phone }),
              availableLanguage: ["az", "ru", "kk", "en"],
            },
          ],
        }
      : {}),
  };
}

export function websiteSchema(name: string, locale: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name,
    url: absoluteUrl(`/${locale}`),
    inLanguage: locale,
    publisher: { "@id": absoluteUrl("/#organization") },
  };
}

/** Yolun əvvəlinə dil prefiksi əlavə edir (struktur datada relativ URL olmaz). */
function localePath(path: string, locale?: string) {
  if (!locale || !path.startsWith("/")) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** `url` verilməzsə element "cari səhifə" sayılır (schema.org-da icazəlidir). */
export function breadcrumbSchema(items: { name: string; url?: string }[], locale?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: absoluteUrl(localePath(item.url, locale)) } : {}),
    })),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

export function articleSchema({
  title,
  description,
  path,
  publishedTime,
  modifiedTime,
  author,
  image,
  locale,
}: {
  title: string;
  description: string;
  path: string;
  publishedTime: string;
  modifiedTime?: string;
  author?: string;
  image: string;
  locale: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": absoluteUrl(`${path}#article`),
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(path) },
    headline: title,
    description,
    datePublished: publishedTime,
    dateModified: modifiedTime ?? publishedTime,
    ...(author ? { author: { "@type": "Person", name: author } } : {}),
    image: [image],
    inLanguage: locale,
    publisher: { "@id": absoluteUrl("/#organization") },
  };
}
