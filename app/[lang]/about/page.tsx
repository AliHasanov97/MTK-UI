import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { About, Faq } from "../components/Sections";
import { Stats } from "../components/Stats";
import { Closing } from "../components/Closing";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.haqqimizda;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/about",
    locale: lang,
  });
}

export default async function AboutPage() {
  const locale = await getLocale();
  const c = getContent(locale).pages.haqqimizda;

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
      <About />
      <Stats />
      <Faq />
      <Closing />
    </SiteShell>
  );
}
