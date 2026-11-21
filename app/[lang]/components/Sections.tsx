import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  AnalyticsIcon,
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  ListIcon,
  LoginIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  ReceiptIcon,
  ShieldIcon,
  SupportIcon,
  UserIcon,
} from "./icons";
import { LoginButton } from "./LoginButton";
import { SectionHead } from "./SectionHead";
import { formatArticleDate, getLatestArticles } from "../lib/api/articles";
import { getContent, type FeatureKey } from "../content";
import { getCompanyContactInfo } from "../lib/api/company";

/** İkon sabit açar ilə seçilir — tərcümə olunmuş başlıqdan asılı deyil. */
function residentIcon(key: FeatureKey) {
  switch (key) {
    case "debt":
      return <ReceiptIcon size={17} />;
    case "reports":
      return <AnalyticsIcon size={17} />;
    case "appeal":
      return <SupportIcon size={17} />;
    default:
      return <UserIcon size={17} />;
  }
}

function securityIcon(key: FeatureKey) {
  switch (key) {
    case "roles":
      return <ShieldIcon size={19} />;
    case "auth":
      return <LoginIcon size={19} />;
    case "audit":
      return <ListIcon size={19} />;
    default:
      return <ReceiptIcon size={19} />;
  }
}

/** Backend-də doldurulmamış sahələr (`"Əlavə olunacaq"`) üçün yerli placeholder. */
function orPlaceholder(value: string | null | undefined, placeholder: string) {
  if (!value || !value.trim() || /əlavə olunacaq/i.test(value)) return placeholder;
  return value;
}

/* ---------- Əvvəl / indi ---------- */

export async function Compare() {
  const locale = await getLocale();
  const c = getContent(locale).compare;

  return (
    <section className="c-section" id="muqayise">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />
        <div className="c-compare-grid">
          <div className="c-compare-col is-before">
            <h3>{c.before}</h3>
            <ul>
              {c.beforeItems.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="c-compare-col is-after">
            <h3>{c.after}</h3>
            <ul>
              {c.afterItems.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Sakinlər ---------- */

export async function Residents() {
  const locale = await getLocale();
  const c = getContent(locale).residents;

  return (
    <section className="c-section" id="sakinler">
      <div className="c-wrap">
        <div className="c-residents">
          <div className="c-residents-inner">
            <div className="c-residents-copy">
              <span className="c-badge c-badge-terracotta">{c.badge}</span>
              <h2>
                {c.title1}
                <br />
                {c.title2}
              </h2>
              <p className="c-residents-lead">{c.lead}</p>
              <LoginButton className="c-btn c-btn-orange">
                {c.login}
                <span className="c-btn-arrow">
                  <ArrowRightIcon size={16} />
                </span>
              </LoginButton>
            </div>

            <div className="c-residents-grid">
              {c.items.map((f) => (
                <article className="c-feature" key={f.key}>
                  <span className="c-feature-icon" aria-hidden="true">
                    {residentIcon(f.key)}
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Təhlükəsizlik ---------- */

export async function Security() {
  const locale = await getLocale();
  const c = getContent(locale).security;

  return (
    <section className="c-section" id="tehlukesizlik">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />
        <div className="c-security-grid">
          {c.items.map((s) => (
            <article className="c-feature" key={s.key}>
              <span className="c-feature-icon" aria-hidden="true">
                {securityIcon(s.key)}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Haqqımızda ---------- */

export async function About() {
  const locale = await getLocale();
  const c = getContent(locale).about;

  return (
    <section className="c-section" id="haqqinda">
      <div className="c-wrap">
        <div className="c-about-card">
          <div>
            <span className="c-badge c-badge-terracotta">{c.badge}</span>
            <h2>
              {c.title1}
              <br />
              {c.title2}
            </h2>
          </div>
          <div className="c-about-text">
            {c.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <div className="c-tags">
              {c.values.map((v) => (
                <span key={v}>{v}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Son xəbərlər ---------- */

export async function LatestNews() {
  const locale = await getLocale();
  const [articles, t] = await Promise.all([getLatestArticles(3, locale), getTranslations("common")]);
  const c = getContent(locale).news;

  return (
    <section className="c-section" id="xeberler">
      <div className="c-wrap">
        <SectionHead
          title={c.title}
          subtitle={c.subtitle}
          action={{ href: "/news", label: c.action }}
        />

        {articles.length === 0 ? (
          <p className="c-news-empty">{c.empty}</p>
        ) : (
          <div className="c-news-grid">
            {articles.map((a) => {
              const publishedAt = a.publishedAt ?? a.createdAt;
              return (
                <Link key={a.id} href={`/news/${a.id}`} className="c-news-card">
                  <div className="c-news-top">
                    <span className="c-badge c-badge-terracotta">{c.badge}</span>
                    <span className="c-news-date">
                      <CalendarIcon size={12} />
                      {formatArticleDate(publishedAt, locale)}
                    </span>
                  </div>
                  <h3>{a.title}</h3>
                  <p>{a.summary}</p>
                  <div className="c-news-foot">
                    <span className="c-read-pill">
                      {c.readMore}
                      <ArrowRightIcon size={13} />
                    </span>
                    <span className="c-read-time">{c.readTime}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {/* Xəbər məzmunu hələ yalnız AZ-dır — AZ olmayan səhifələrdə qeyd göstərilir. */}
        {locale !== "az" && articles.length > 0 && (
          <p className="c-news-empty">{t("contentAzOnly")}</p>
        )}
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

export async function Faq() {
  const locale = await getLocale();
  const c = getContent(locale).faq;

  return (
    <section className="c-section" id="faq">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />
        <div className="c-faq">
          {c.items.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Əlaqə ---------- */

export async function Contact() {
  const [locale, company] = await Promise.all([getLocale(), getCompanyContactInfo()]);
  const c = getContent(locale).contact;

  const cards = [
    {
      icon: <MailIcon size={17} />,
      className: "is-mail",
      label: c.email,
      value: company.email,
      hint: c.write,
      href: company.email ? `mailto:${company.email}` : undefined,
    },
    {
      icon: <PhoneIcon size={17} />,
      className: "is-phone",
      label: c.phone,
      value: orPlaceholder(company.phone, c.placeholder),
      hint: c.call,
      href: company.phone ? `tel:${company.phone.replace(/[^\d+]/g, "")}` : undefined,
    },
    {
      icon: <PinIcon size={17} />,
      className: "is-pin",
      label: c.address,
      value: orPlaceholder(company.address, c.placeholder),
      href: undefined,
    },
    {
      icon: <ClockIcon size={17} />,
      className: "is-clock",
      label: c.hours,
      value: orPlaceholder(company.workHours, c.placeholder),
      href: undefined,
    },
  ];

  return (
    <section className="c-section" id="elaqe">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />
        <div className="c-contact-grid">
          {cards.map((card) => {
            const body = (
              <>
                <span className="c-feature-icon" aria-hidden="true">
                  {card.icon}
                </span>
                <span className="c-contact-card-body">
                  <small>{card.label}</small>
                  <strong>{card.value}</strong>
                  {card.hint && <span className="c-contact-hint">{card.hint}</span>}
                </span>
              </>
            );
            return card.href ? (
              <a key={card.label} href={card.href} className={`c-contact-card ${card.className}`}>
                {body}
              </a>
            ) : (
              <div key={card.label} className={`c-contact-card ${card.className}`}>
                {body}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
