import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { VideoFeature } from "../components/VideoFeature";
import { guides } from "../guides";
import { ROLE_LABELS } from "../lib/auth/roleConstants";
import { pageMetadata } from "../lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "İstifadə təlimatı",
    description:
      "12 modul üzrə addım-addım təlimat: bina və mənzil qeydiyyatı, borc hesablanması, ödənişlər, hesabatlar, HR və istifadəçi rolları.",
    path: "/telimat",
  });
}

export default function GuidesPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="TƏLİMAT"
        title={
          <>
            Sistemdən istifadə <span>təlimatı.</span>
          </>
        }
        lead="Hər bölmə üçün addım-addım izahat. Bölməni seçin və ya rolunuza uyğun təlimatlara baxın."
        crumbs={[{ label: "Təlimat" }]}
      />

      <section className="c-section">
        <div className="c-wrap">
          <div className="c-video-feature-wrap">
            <VideoFeature />
          </div>
          <div className="c-guide-grid">
            {guides.map((g) => (
              <Link key={g.slug} href={`/telimat/${g.slug}`} className="c-guide-card">
                <span className="c-module-icon is-terracotta" aria-hidden="true" style={{ fontSize: 18 }}>
                  {g.icon}
                </span>
                <h3>{g.title}</h3>
                <p>{g.summary}</p>
                <div className="c-tags">
                  {g.roles.map((r) => (
                    <span key={r}>{ROLE_LABELS[r]}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
