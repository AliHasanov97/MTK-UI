import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { VideoFeature } from "../components/VideoFeature";
import { Modules } from "../components/Modules";
import { Flow } from "../components/Flow";
import { Roles } from "../components/Roles";
import { Compare, Security } from "../components/Sections";
import { Closing } from "../components/Closing";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.sistem;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/system",
    locale: lang,
  });
}

export default async function SystemPage() {
  const locale = await getLocale();
  const c = getContent(locale).pages.sistem;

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
      <section className="c-section c-section-tight">
        <div className="c-wrap">
          <VideoFeature />
        </div>
      </section>
      <Modules detailed />
      <Compare />
      <Flow />
      <Roles />
      <Security />
      <Closing />
    </SiteShell>
  );
}
