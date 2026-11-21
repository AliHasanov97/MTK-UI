import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { VideoFeature } from "../components/VideoFeature";
import { getGuides } from "../guides";
import { roleLabel } from "../lib/auth/roleConstants";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.telimat;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/guides",
    locale: lang,
  });
}

export default async function GuidesPage() {
  const locale = await getLocale();
  const c = getContent(locale).pages.telimat;
  const guides = getGuides(locale);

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

      <section className="c-section">
        <div className="c-wrap">
          <div className="c-video-feature-wrap">
            <VideoFeature />
          </div>
          <div className="c-guide-grid">
            {guides.map((g) => (
              <Link key={g.slug} href={`/guides/${g.slug}`} className="c-guide-card">
                <span className="c-module-icon is-terracotta" aria-hidden="true" style={{ fontSize: 18 }}>
                  {g.icon}
                </span>
                <h3>{g.title}</h3>
                <p>{g.summary}</p>
                <div className="c-tags">
                  {g.roles.map((r) => (
                    <span key={r}>{roleLabel(r, locale)}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
