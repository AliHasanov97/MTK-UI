import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SiteShell } from "../../components/SiteShell";
import { BBCode } from "../../components/BBCode";
import { JsonLd } from "../../components/JsonLd";
import { ArrowRightIcon } from "../../components/icons";
import { formatArticleDate, getPublishedArticle, publicArticleFileUrl } from "../../lib/api/articles";
import { getCompanyName } from "../../lib/api/company";
import { articleSchema, breadcrumbSchema } from "../../lib/schema";
import { DEFAULT_OG_IMAGE, pageMetadata } from "../../lib/seo";
import { absoluteUrl } from "@/lib/site";
import { getContent } from "../../content";

type Props = { params: Promise<{ lang: string; id: string }> };

const IMAGE_FILE_EXTENSION = /\.(avif|bmp|gif|jpe?g|png|svg|tiff?|webp)$/i;

function isImageAttachment(file: { fileName: string; mimeType: string }) {
  const mimeType = file.mimeType.trim().toLowerCase();
  return mimeType.startsWith("image/") || IMAGE_FILE_EXTENSION.test(file.fileName);
}

/** BBCode mətnindən təsvir üçün təmiz mətn (teqlər və artıq boşluqlar çıxarılır). */
function plainText(source: string) {
  return source
    .replace(/\[\/?[^\]]*\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** `generateMetadata` və JSON-LD eyni təsviri işlətsin deyə bir yerdə. */
function articleDescription(article: { summary: string; content: string }, fallback: string) {
  return article.summary?.trim() || plainText(article.content).slice(0, 155) || fallback;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, id } = await params;
  const article = await getPublishedArticle(id, lang);
  const c = getContent(lang).pages.xeberler;
  if (!article) return { title: c.notFoundTitle, robots: { index: false, follow: false } };

  const image = article.fileAttachments.find((file) => file.isPublic && isImageAttachment(file));

  return pageMetadata({
    title: article.title,
    description: articleDescription(article, c.articleFallback),
    path: `/news/${article.id}`,
    locale: lang,
    article: {
      publishedTime: article.publishedAt ?? article.createdAt,
      authors: article.createdByFullName ? [article.createdByFullName] : undefined,
    },
    image: image ? { url: publicArticleFileUrl(image.id), alt: article.title } : undefined,
  });
}

export default async function NewsItemPage({ params }: Props) {
  const { lang, id } = await params;
  const article = await getPublishedArticle(id, lang);
  if (!article) notFound();
  const publicFiles = article.fileAttachments.filter((file) => file.isPublic);
  const imageFiles = publicFiles.filter(isImageAttachment);
  const downloadableFiles = publicFiles.filter((file) => !isImageAttachment(file));
  const publishedAt = article.publishedAt ?? article.createdAt;
  const dateLabel = formatArticleDate(publishedAt, lang);
  const companyName = await getCompanyName();
  const content = getContent(lang);
  const c = content.pages.xeberler;
  const tNav = await getTranslations("nav");
  const schemaImage = imageFiles.length
    ? absoluteUrl(publicArticleFileUrl(imageFiles[0].id))
    : absoluteUrl(DEFAULT_OG_IMAGE.url);

  return (
    <SiteShell>
      <JsonLd
        data={articleSchema({
          title: article.title,
          description: articleDescription(article, c.articleFallback),
          path: `/${lang}/news/${article.id}`,
          publishedTime: publishedAt,
          author: article.createdByFullName || undefined,
          image: schemaImage,
          locale: lang,
        })}
      />
      <JsonLd
        data={breadcrumbSchema(
          [
            { name: tNav("home"), url: "/" },
            { name: c.crumb, url: "/news" },
            { name: article.title },
          ],
          lang,
        )}
      />
      <header className="c-article-head">
        <Link className="c-article-back" href="/news">
          <span aria-hidden="true">←</span> {c.backAll}
        </Link>
        <div className="c-article-kicker">
          <span className="c-article-dot" aria-hidden="true" />
          {c.crumb}
          <span className="c-article-kicker-separator">/</span>
          <time dateTime={publishedAt}>{dateLabel}</time>
        </div>
        <h1>{article.title}</h1>
        {article.summary && <p className="c-article-summary">{article.summary}</p>}
        {article.createdByFullName && (
          <p className="c-article-byline">
            {c.author} <strong>{article.createdByFullName}</strong>
          </p>
        )}
      </header>

      {/* SiteShell artıq <main> verir — iç-içə main HTML-də icazəli deyil. */}
      <div className="c-article-layout">
        <article className="c-article-card">
          <BBCode source={article.content} className="c-article-content" />
          {imageFiles.length > 0 && (
            <div className="c-article-images" aria-label={c.imagesAria}>
              {imageFiles.map((file, index) => (
                <figure className="c-article-image-item" key={file.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={publicArticleFileUrl(file.id)}
                    alt={c.imageAlt.replace("{title}", article.title).replace("{n}", String(index + 1))}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{file.fileName}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {downloadableFiles.length > 0 && (
            <section className="c-files" aria-label={c.filesAria}>
              <div className="c-files-heading">
                <span className="c-files-icon" aria-hidden="true">
                  ↳
                </span>
                <div>
                  <h2>{c.filesTitle}</h2>
                  <p>{c.filesLead}</p>
                </div>
              </div>
              <ul>
                {downloadableFiles.map((file) => (
                  <li key={file.id}>
                    <a href={publicArticleFileUrl(file.id)} download>
                      <span className="c-file-type" aria-hidden="true">
                        {file.fileName.split(".").pop()?.toUpperCase() ?? "FILE"}
                      </span>
                      <span className="c-file-name">{file.fileName}</span>
                      {file.mimeType && <small>{file.mimeType.toUpperCase()}</small>}
                      <span className="c-file-dl">{c.download}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <footer className="c-article-footer">
            <span>
              {companyName} · {c.footerMeta}
            </span>
            <Link href="/news">
              {c.otherNews} <ArrowRightIcon size={13} />
            </Link>
          </footer>
        </article>
      </div>
    </SiteShell>
  );
}
