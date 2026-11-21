import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { LoginButton } from "../components/LoginButton";
import { VideoExperience } from "../components/VideoExperience";
import { getGuide } from "../guides";
import { absoluteUrl } from "@/lib/site";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";
import {
  VIDEO_EMBED_URL,
  VIDEO_POSTER,
  VIDEO_UPLOAD_DATE,
  VIDEO_YOUTUBE_URL,
  getVideoMeta,
} from "../video";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.taqdimat;
  const meta = getVideoMeta(lang);
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/presentation",
    locale: lang,
    image: {
      url: VIDEO_POSTER,
      width: 1280,
      height: 720,
      alt: meta.title,
    },
  });
}

const relatedSlugs = ["buildings", "finance", "hr", "users"];

export default async function VideoPage() {
  const locale = await getLocale();
  const c = getContent(locale).pages.taqdimat;
  const meta = getVideoMeta(locale);
  const related = relatedSlugs
    .map((slug) => getGuide(slug, locale))
    .filter((guide) => guide !== undefined);

  const videoSchema = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: meta.title,
    description: meta.description,
    thumbnailUrl: [VIDEO_POSTER],
    uploadDate: VIDEO_UPLOAD_DATE,
    duration: "PT24M",
    contentUrl: VIDEO_YOUTUBE_URL,
    embedUrl: VIDEO_EMBED_URL,
    inLanguage: locale,
    isFamilyFriendly: true,
    publisher: {
      "@id": absoluteUrl("/#organization"),
    },
  };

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
        crumbs={[
          { href: "/system", label: c.crumbSystem },
          { label: c.crumb },
        ]}
      />

      <section className="c-section">
        <div className="c-wrap">
          <VideoExperience />

          <div className="c-video-summary">
            <div>
              <span className="c-badge c-badge-terracotta">{c.badge}</span>
              <h2>{c.summaryTitle}</h2>
              <p>{c.summaryText}</p>
              <p className="c-video-note">{c.note}</p>
            </div>
            <div className="c-video-summary-points" aria-label={c.pointsAria}>
              {c.points.map((point) => (
                <span key={point}>{point}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="c-section c-section-tight">
        <div className="c-wrap">
          <div className="c-sec-head">
            <div>
              <h2>{c.guidesTitle}</h2>
              <p>{c.guidesLead}</p>
            </div>
            <Link className="c-pill-link" href="/guides">
              {c.allGuides}
            </Link>
          </div>

          <div className="c-guide-grid">
            {related.map((guide) => (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="c-guide-card"
              >
                <span
                  className="c-module-icon is-terracotta"
                  aria-hidden="true"
                  style={{ fontSize: 18 }}
                >
                  {guide.icon}
                </span>
                <h3>{guide.title}</h3>
                <p>{guide.summary}</p>
                <span className="c-video-guide-link">{c.guideLink}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="c-section c-section-tight">
        <div className="c-wrap">
          <div className="c-video-cta">
            <div>
              <h2>{c.ctaTitle}</h2>
              <p>{c.ctaText}</p>
            </div>
            <div className="c-video-cta-actions">
              <LoginButton className="c-btn c-btn-orange">{c.ctaLogin}</LoginButton>
              <Link className="c-btn c-btn-ghost" href="/guides">
                {c.ctaGuides}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(videoSchema).replace(/</g, "\\u003c"),
        }}
      />
    </SiteShell>
  );
}
