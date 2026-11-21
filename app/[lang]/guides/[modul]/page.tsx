import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { SiteShell } from "../../components/SiteShell";
import { PageHero } from "../../components/PageHero";
import { LoginButton } from "../../components/LoginButton";
import { GuideVideoPlayer } from "../../components/GuideVideoPlayer";
import { getGuide, getGuides } from "../../guides";
import { roleLabel } from "../../lib/auth/roleConstants";
import { pageMetadata } from "../../lib/seo";
import { formatVideoTime, getGuideVideo } from "../../video";
import { getContent } from "../../content";

type Props = { params: Promise<{ lang: string; modul: string }> };

export function generateStaticParams() {
  return getGuides("az").map((g) => ({ modul: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, modul } = await params;
  const guide = getGuide(modul, lang);
  if (!guide) return { title: "Təlimat", robots: { index: false, follow: false } };

  return pageMetadata({
    title: `${guide.title} — ${getContent(lang).pages.telimat.metaTitle}`,
    description: guide.summary,
    path: `/guides/${guide.slug}`,
    locale: lang,
  });
}

export default async function GuidePage({ params }: Props) {
  const { lang, modul } = await params;
  const guide = getGuide(modul, lang);
  if (!guide) notFound();

  const locale = await getLocale();
  const c = getContent(locale).pages.telimat;
  const guides = getGuides(locale);
  const related = guide.related
    .map((slug) => getGuide(slug, locale))
    .filter((item) => item !== undefined);
  const video = getGuideVideo(guide.slug, locale);

  return (
    <SiteShell>
      <PageHero
        eyebrow={c.eyebrow}
        title={guide.title}
        lead={guide.summary}
        crumbs={[{ href: "/guides", label: c.crumb }, { label: guide.title }]}
      >
        <div className="c-page-roles">
          <small>{c.rolesLabel}</small>
          {guide.roles.map((r) => (
            <span key={r}>{roleLabel(r, locale)}</span>
          ))}
        </div>
      </PageHero>

      <div className="c-wrap c-guide-layout">
        <aside className="c-guide-aside" aria-label={c.sectionsAria}>
          <strong>{c.guidesLabel}</strong>
          {guides.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} aria-current={g.slug === guide.slug ? "page" : undefined}>
              {g.title}
            </Link>
          ))}
        </aside>

        <article className="c-prose">
          {video && (
            <section
              className="c-guide-video"
              id="video"
              aria-labelledby="guide-video-title"
            >
              <div className="c-guide-video-head">
                <div>
                  <span className="c-badge c-badge-terracotta">{c.videoBadge}</span>
                  <h2 id="guide-video-title">{video.title}</h2>
                  <p>{video.summary}</p>
                </div>
                <span className="c-guide-video-time">
                  {formatVideoTime(video.duration)}
                </span>
              </div>
              <GuideVideoPlayer
                video={video}
                title={`${video.title} — ${c.videoTitleSuffix}`}
              />
            </section>
          )}

          {guide.sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              <ol>
                {s.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}

          {guide.tips.length > 0 && (
            <section className="c-tips">
              <h2>{c.tipsTitle}</h2>
              <ul>
                {guide.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
          )}

          {related.length > 0 && (
            <section>
              <h2>{c.relatedTitle}</h2>
              <div className="c-related">
                {related.map((g) => (
                  <Link key={g.slug} href={`/guides/${g.slug}`}>
                    {g.icon} {g.title}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="c-guide-cta">
            <LoginButton className="c-btn c-btn-orange">{c.panelLogin}</LoginButton>
          </div>
        </article>
      </div>
    </SiteShell>
  );
}
