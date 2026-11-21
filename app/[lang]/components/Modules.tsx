import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getContent, type ModuleKey } from "../content";
import { SectionHead } from "./SectionHead";
import {
  AnalyticsIcon,
  BuildingIcon,
  HrIcon,
  InventoryIcon,
  ReceiptIcon,
  ShieldIcon,
  SupportIcon,
  SwapIcon,
} from "./icons";

/** İkon sabit açar ilə seçilir — tərcümə olunmuş başlıqdan asılı deyil. */
function moduleIcon(key: ModuleKey) {
  switch (key) {
    case "buildings":
      return <BuildingIcon size={19} />;
    case "contracts":
      return <ReceiptIcon size={19} />;
    case "transactions":
      return <SwapIcon size={19} />;
    case "reports":
      return <AnalyticsIcon size={19} />;
    case "inventory":
      return <InventoryIcon size={19} />;
    case "hr":
      return <HrIcon size={19} />;
    case "appeals":
      return <SupportIcon size={19} />;
    default:
      return <ShieldIcon size={19} />;
  }
}

function moduleAccent(key: ModuleKey) {
  if (key === "contracts" || key === "transactions" || key === "reports") return "is-terracotta";
  if (key === "buildings" || key === "inventory" || key === "appeals") return "is-olive";
  return "is-forest";
}

export async function Modules({ detailed = false }: { detailed?: boolean }) {
  const locale = await getLocale();
  const c = getContent(locale).modules;

  return (
    <section className="c-section" id="imkanlar">
      <div className="c-wrap">
        <SectionHead title={c.title} subtitle={c.subtitle} />

        <div className="c-module-grid">
          {c.items.map((m, i) => (
            <article className="c-module" key={m.key}>
              <div className="c-module-top">
                <span className={`c-module-icon ${moduleAccent(m.key)}`} aria-hidden="true">
                  {moduleIcon(m.key)}
                </span>
                <span className="c-module-num">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              {detailed && (
                <>
                  <ul className="c-module-points">
                    {m.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  {m.guideSlug && (
                    <Link className="c-text-link c-module-link" href={`/guides/${m.guideSlug}`}>
                      {c.guideLink}
                    </Link>
                  )}
                </>
              )}
            </article>
          ))}
        </div>

        {!detailed && (
          <div className="c-more-row">
            <Link className="c-text-link" href="/system">
              {c.moreSystem}
            </Link>
            <Link className="c-text-link" href="/guides">
              {c.moreGuides}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
