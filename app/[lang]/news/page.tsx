import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { ArrowRightIcon, CalendarIcon } from "../components/icons";
import { Closing } from "../components/Closing";
import { formatArticleDate, getLatestArticles } from "../lib/api/articles";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.xeberler;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/news",
    locale: lang,
  });
}

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  // Backend-də "bütün yayımlanmışlar" səhifələməsi yoxdur, yalnız "son N" endpoint-i var.
  // `locale` ötürülür — yalnız cari dildə olan xəbərlər gəlir.
  const locale = await getLocale();
  const articles = await getLatestArticles(50, locale);
  const content = getContent(locale);
  const c = content.pages.xeberler;
  const news = content.news;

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
          {articles.length === 0 ? (
            <p className="c-news-empty">{c.empty}</p>
          ) : (
            <div className="c-news-grid">
              {articles.map((a) => {
                const publishedAt = a.publishedAt ?? a.createdAt;
                return (
                  <Link key={a.id} href={`/news/${a.id}`} className="c-news-card">
                    <div className="c-news-top">
                      <span className="c-badge c-badge-terracotta">{news.badge}</span>
                      <span className="c-news-date">
                        <CalendarIcon size={12} />
                        {formatArticleDate(publishedAt, locale)}
                      </span>
                    </div>
                    <h3>{a.title}</h3>
                    <p>{a.summary}</p>
                    <div className="c-news-foot">
                      <span className="c-read-pill">
                        {news.readMore}
                        <ArrowRightIcon size={13} />
                      </span>
                      <span className="c-read-time">{news.readTime}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Closing />
    </SiteShell>
  );
}
