import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";
import { getCompanyContactInfo, getCompanyName } from "../lib/api/company";
import { DownloadIcon, MailIcon, PhoneIcon, PinIcon } from "./icons";
import { getContent } from "../content";

export async function Footer() {
  const [locale, name, contact] = await Promise.all([
    getLocale(),
    getCompanyName(),
    getCompanyContactInfo(),
  ]);
  const c = getContent(locale).footer;

  return (
    <footer className="site-footer">
      <div className="c-footer-inner">
        <div className="c-footer-brand">
          <Logo name={name} href="/" variant="footer" />
          <p className="c-footer-note">{c.note}</p>

          <Link className="c-footer-app" href="/#android">
            <span className="c-footer-app-icon" aria-hidden="true">
              <DownloadIcon size={15} />
            </span>
            <span>
              <strong>{c.appTitle}</strong>
              <small>{c.appSub}</small>
            </span>
          </Link>
        </div>

        <nav className="c-footer-col" aria-label={c.product}>
          <h4>{c.product}</h4>
          <Link href="/system">{c.system}</Link>
          <Link href="/presentation">{c.video}</Link>
          <Link href="/guides">{c.guides}</Link>
          <Link href="/news">{c.news}</Link>
          <Link href="/faq">{c.faq}</Link>
        </nav>

        <nav className="c-footer-col" aria-label={c.company}>
          <h4>{c.company}</h4>
          <Link href="/about">{c.about}</Link>
          <Link href="/contact">{c.contactLink}</Link>
          <Link href="/privacy">{c.privacy}</Link>
        </nav>

        <div className="c-footer-col c-footer-contact">
          <h4>{c.contact}</h4>
          <a href={`mailto:${contact.email}`}>
            <MailIcon size={14} />
            {contact.email}
          </a>
          {contact.phone && (
            <a href={`tel:${contact.phone.replace(/\s+/g, "")}`}>
              <PhoneIcon size={14} />
              {contact.phone}
            </a>
          )}
          <span>
            <PinIcon size={14} />
            {contact.address}
          </span>
        </div>
      </div>

      <div className="c-footer-bottom">
        <span>
          © {new Date().getFullYear()} {name}. {c.rights}
        </span>
        <div className="c-footer-bottom-links">
          <Link href="/privacy">{c.privacy}</Link>
          <Link href="/faq">{c.faq}</Link>
          <a
            className="c-footer-made"
            href="https://www.linkedin.com/in/alihasanov97"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={c.madeByAria}
          >
            <span className="c-footer-made-label">{c.madeBy}</span>
            <strong>Əli Həsənov</strong>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
              <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
