import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { Faq } from "../components/Sections";
import { Closing } from "../components/Closing";
import { JsonLd } from "../components/JsonLd";
import { faqSchema } from "../lib/schema";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.faq;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/faq",
    locale: lang,
  });
}

export default async function FaqPage() {
  const locale = await getLocale();
  const content = getContent(locale);
  const c = content.pages.faq;

  return (
    <SiteShell>
      <JsonLd data={faqSchema(content.faq.items)} />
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
      <Faq />
      <Closing />
    </SiteShell>
  );
}
