import { getLocale } from "next-intl/server";
import { ArrowRightIcon } from "./icons";
import { LoginButton } from "./LoginButton";
import { getContent } from "../content";

export async function Hero() {
  const locale = await getLocale();
  const c = getContent(locale).hero;

  return (
    <section className="c-hero">
      <div className="c-wrap c-hero-inner">
        <span className="c-badge c-badge-lime">{c.badge}</span>

        <h1>
          {c.title1}
          <br />
          <span>{c.title2}</span>
        </h1>

        <p className="c-hero-lead">{c.lead}</p>

        <div className="c-hero-actions">
          <LoginButton className="c-btn c-btn-orange">
            {c.login}
            <span className="c-btn-arrow">
              <ArrowRightIcon size={17} />
            </span>
          </LoginButton>
          <a className="c-hero-hint" href="#imkanlar">
            {c.explore}
          </a>
        </div>

        <div className="c-hero-stats">
          {c.stats.map((s) => (
            <div className="c-hero-stat" key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
