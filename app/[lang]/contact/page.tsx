import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { Contact } from "../components/Sections";
import { Closing } from "../components/Closing";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.elaqe;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/contact",
    locale: lang,
  });
}

export default async function ContactPage() {
  const locale = await getLocale();
  const c = getContent(locale).pages.elaqe;

  return (
    <SiteShell>
      <PageHero
        eyebrow={c.eyebrow}
        title={
          <>
            {c.title1}
            <span>{c.title2}</span>
            {c.title3}
          </>
        }
        lead={c.lead}
        crumbs={[{ label: c.crumb }]}
      />

      <Contact />

      <section className="c-section">
        <div className="c-wrap">
          <div className="c-prose c-prose-card">
            <h2>{c.reasonsTitle}</h2>
            <ul>
              <li>{c.reasonAccount}</li>
              <li>
                {c.reasonUsageLead}
                <Link href="/guides">{c.reasonUsageGuides}</Link>
                {c.reasonUsageAnd}
                <Link href="/faq">{c.reasonUsageFaq}</Link>
                {c.reasonUsageTail}
              </li>
              <li>{c.reasonDebt}</li>
            </ul>
          </div>
        </div>
      </section>

      <Closing />
    </SiteShell>
  );
}
