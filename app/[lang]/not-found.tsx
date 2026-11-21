import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { StatusPage } from "./components/StatusPage";
import { BackButton } from "./components/BackButton";
import { getCompanyName } from "./lib/api/company";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function NotFound() {
  const [name, t, tNav] = await Promise.all([
    getCompanyName(),
    getTranslations("notFound"),
    getTranslations("nav"),
  ]);

  const links = [
    { href: "/system", label: tNav("sistem") },
    { href: "/guides", label: tNav("telimat") },
    { href: "/news", label: tNav("xeberler") },
    { href: "/faq", label: tNav("faq") },
    { href: "/contact", label: tNav("elaqe") },
  ];

  return (
    <StatusPage
      code="404"
      brand={name}
      title={t("title")}
      text={t("text")}
      extra={
        <nav className="sp-links" aria-label={t("usefulLinks")}>
          <small>{t("usefulLinks")}</small>
          <div>
            {links.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      }
    >
      <Link href="/" className="sp-btn sp-btn-primary">
        {t("backHome")}
      </Link>
      <BackButton className="sp-btn" />
    </StatusPage>
  );
}
