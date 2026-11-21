import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { JsonLd } from "./JsonLd";
import { breadcrumbSchema } from "../lib/schema";

export async function PageHero({
  eyebrow,
  title,
  lead,
  crumbs = [],
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  crumbs?: { href?: string; label: string }[];
  children?: ReactNode;
}) {
  const locale = await getLocale();
  const t = await getTranslations("nav");

  // Vizual breadcrumb ilə eyni siyahıdan struktur data qurulur — iki yerdə
  // saxlamaq lazım deyil. Sonuncu element (cari səhifə) `item`-siz qalır.
  const breadcrumbItems = [
    { name: t("home"), url: "/" },
    ...crumbs.map((crumb) => ({ name: crumb.label, url: crumb.href })),
  ];

  return (
    <section className="c-page-hero">
      <JsonLd data={breadcrumbSchema(breadcrumbItems, locale)} />
      <div className="c-wrap">
        <nav className="c-breadcrumb" aria-label={t("breadcrumb")}>
          <Link href="/">{t("home")}</Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              <i>/</i>
              {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
            </span>
          ))}
        </nav>

        <span className="c-badge c-badge-terracotta">{eyebrow}</span>
        <h1>{title}</h1>
        {lead && <p className="c-page-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
