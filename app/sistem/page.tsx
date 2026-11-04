import type { Metadata } from "next";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { VideoFeature } from "../components/VideoFeature";
import { Modules } from "../components/Modules";
import { Flow } from "../components/Flow";
import { Roles } from "../components/Roles";
import { Compare, Security } from "../components/Sections";
import { Closing } from "../components/Closing";
import { pageMetadata } from "../lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Sistem haqqında",
    description:
      "8 modul bir sistemdə: binalar və mənzillər, müqavilələr, borclar, tranzaksiyalar, hesabatlar, inventar, HR və sakin müraciətləri.",
    path: "/sistem",
  });
}

export default function SystemPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="SİSTEM HAQQINDA"
        title={
          <>
            Sistem necə qurulub <span>və nə verir.</span>
          </>
        }
        lead="Modullar, iş axını, rollar və təhlükəsizlik — bir səhifədə."
        crumbs={[{ label: "Sistem haqqında" }]}
      />
      <section className="c-section c-section-tight">
        <div className="c-wrap">
          <VideoFeature />
        </div>
      </section>
      <Modules detailed />
      <Compare />
      <Flow />
      <Roles />
      <Security />
      <Closing />
    </SiteShell>
  );
}
