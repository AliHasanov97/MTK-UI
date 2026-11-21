import { getLocale } from "next-intl/server";
import { getContent } from "../content";
import { SectionHead } from "./SectionHead";

export async function Flow() {
  const locale = await getLocale();
  const c = getContent(locale).flow;

  return (
    <section className="c-section" id="nece-isleyir">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />

        <div className="c-steps c-steps-cols">
          {c.items.map((s, i) => (
            <div className="c-step" key={s.title}>
              <span className="c-step-num" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
