import { getLocale } from "next-intl/server";
import { ArrowRightIcon, MailIcon } from "./icons";
import { LoginButton } from "./LoginButton";
import { getCompanyContactInfo } from "../lib/api/company";
import { getContent } from "../content";

export async function Closing() {
  const [locale, company] = await Promise.all([getLocale(), getCompanyContactInfo()]);
  const c = getContent(locale).closing;

  return (
    <section className="c-closing">
      <div className="c-wrap">
        <div className="c-closing-card">
          <h2>{c.title}</h2>
          <p>{c.text}</p>
          <LoginButton className="c-btn c-btn-white">
            {c.login}
            <span className="c-btn-arrow">
              <ArrowRightIcon size={16} />
            </span>
          </LoginButton>
          <a className="c-closing-contact" href={`mailto:${company.email}`}>
            <MailIcon size={14} />
            {c.contact}
          </a>
        </div>
      </div>
    </section>
  );
}
