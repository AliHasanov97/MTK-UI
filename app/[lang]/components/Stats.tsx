import { getLocale } from "next-intl/server";
import { getContent } from "../content";

export async function Stats() {
  const locale = await getLocale();
  const c = getContent(locale).stats;

  return (
    <section className="c-section-tight">
      <div className="c-wrap">
        <div className="c-statbar" aria-label={c.aria}>
          {c.items.map((s) => (
            <div className="c-stat" key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
