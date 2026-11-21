import { getLocale } from "next-intl/server";
import { getContent } from "../content";
import { SectionHead } from "./SectionHead";

export async function Roles() {
  const locale = await getLocale();
  const c = getContent(locale).roles;

  return (
    <section className="c-section" id="rollar">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />

        <div className="c-role-grid">
          {c.items.map((r) => (
            <article className="c-role" key={r.name}>
              <h3>{r.name}</h3>
              <p>{r.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
