import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteShell } from "../../components/SiteShell";
import { BBCode } from "../../components/BBCode";
import { JsonLd } from "../../components/JsonLd";
import { ArrowRightIcon } from "../../components/icons";
import { formatArticleDate, getPublishedArticle, publicArticleFileUrl } from "../../lib/api/articles";
import { getCompanyName } from "../../lib/api/company";
import { articleSchema, breadcrumbSchema } from "../../lib/schema";
import { DEFAULT_OG_IMAGE, pageMetadata } from "../../lib/seo";
import { absoluteUrl } from "../../lib/site";

type Props = { params: Promise<{ id: string }> };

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
function articleDescription(article: { summary: string; content: string }) {
  return article.summary?.trim() || plainText(article.content).slice(0, 155) || "Kooperativin rəsmi xəbəri.";
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getPublishedArticle((await params).id);
  if (!article) return { title: "Xəbər tapılmadı", robots: { index: false, follow: false } };

  const image = article.fileAttachments.find((file) => file.isPublic && isImageAttachment(file));

  return pageMetadata({
    title: article.title,
    description: articleDescription(article),
    path: `/xeberler/${article.id}`,
    article: {
      publishedTime: article.publishedAt ?? article.createdAt,
      authors: article.createdByFullName ? [article.createdByFullName] : undefined,
    },
    image: image ? { url: publicArticleFileUrl(image.id), alt: article.title } : undefined,
  });
}

export default async function NewsItemPage({ params }: Props) {
  const { id } = await params;
  const article = await getPublishedArticle(id);
  if (!article) notFound();
  const publicFiles = article.fileAttachments.filter((file) => file.isPublic);
  const imageFiles = publicFiles.filter(isImageAttachment);
  const downloadableFiles = publicFiles.filter((file) => !isImageAttachment(file));
  const publishedAt = article.publishedAt ?? article.createdAt;
  const dateLabel = formatArticleDate(publishedAt);
  const companyName = await getCompanyName();
  const schemaImage = imageFiles.length
    ? absoluteUrl(publicArticleFileUrl(imageFiles[0].id))
    : absoluteUrl(DEFAULT_OG_IMAGE.url);

  return (
    <SiteShell>
      <JsonLd
        data={articleSchema({
          title: article.title,
          description: articleDescription(article),
          path: `/xeberler/${article.id}`,
          publishedTime: publishedAt,
          author: article.createdByFullName || undefined,
          image: schemaImage,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Ana səhifə", url: "/" },
          { name: "Xəbərlər", url: "/xeberler" },
          { name: article.title },
        ])}
      />
      <header className="c-article-head">
        <Link className="c-article-back" href="/xeberler">
          <span aria-hidden="true">←</span> Bütün xəbərlər
        </Link>
        <div className="c-article-kicker">
          <span className="c-article-dot" aria-hidden="true" />
          Xəbərlər
          <span className="c-article-kicker-separator">/</span>
          <time dateTime={publishedAt}>{dateLabel}</time>
        </div>
        <h1>{article.title}</h1>
        {article.summary && <p className="c-article-summary">{article.summary}</p>}
        {article.createdByFullName && (
          <p className="c-article-byline">
            Müəllif <strong>{article.createdByFullName}</strong>
          </p>
        )}
      </header>

      {/* SiteShell artıq <main> verir — iç-içə main HTML-də icazəli deyil. */}
      <div className="c-article-layout">
        <article className="c-article-card">
          <BBCode source={article.content} className="c-article-content" />
          {imageFiles.length > 0 && (
            <div className="c-article-images" aria-label="Xəbər şəkilləri">
              {imageFiles.map((file, index) => (
                <figure className="c-article-image-item" key={file.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={publicArticleFileUrl(file.id)}
                    alt={`${article.title} — şəkil ${index + 1}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{file.fileName}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {downloadableFiles.length > 0 && (
            <section className="c-files" aria-label="Əlavə fayllar">
              <div className="c-files-heading">
                <span className="c-files-icon" aria-hidden="true">
                  ↳
                </span>
                <div>
                  <h2>Əlavə fayllar</h2>
                  <p>Xəbərlə bağlı sənədlər və materiallar</p>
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
                      <span className="c-file-dl">Endir ↓</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <footer className="c-article-footer">
            <span>{companyName} · Xəbərlər və elanlar</span>
            <Link href="/xeberler">
              Digər xəbərlərə bax <ArrowRightIcon size={13} />
            </Link>
          </footer>
        </article>
      </div>
    </SiteShell>
  );
}
