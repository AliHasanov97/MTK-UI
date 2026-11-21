import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { pageMetadata } from "../lib/seo";
import { getContent } from "../content";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const c = getContent(lang).pages.mexfilik;
  return pageMetadata({
    title: c.metaTitle,
    description: c.metaDescription,
    path: "/privacy",
    locale: lang,
  });
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const c = getContent(locale).pages.mexfilik;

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
        crumbs={[{ label: c.crumb }]}
      />

      <section className="c-section">
        <div className="c-wrap">
          <article className="c-prose c-prose-card c-prose-narrow">
            {c.sections.map((section) => (
              <div key={section.heading}>
                <h2>{section.heading}</h2>
                {section.text && <p>{section.text}</p>}
                {section.list && (
                  <ul>
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            <p>
              <small>{c.disclaimer}</small>
            </p>
          </article>
        </div>
      </section>
    </SiteShell>
  );
}
