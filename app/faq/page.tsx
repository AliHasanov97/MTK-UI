import type { Metadata } from "next";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { Faq } from "../components/Sections";
import { Closing } from "../components/Closing";
import { JsonLd } from "../components/JsonLd";
import { faqs } from "../landingContent";
import { faqSchema } from "../lib/schema";
import { pageMetadata } from "../lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Tez-tez verilən suallar",
    description:
      "Giriş, borc hesablanması, müraciətlər, hesabatlar və mobil istifadə haqqında tez-tez verilən suallar və qısa cavablar.",
    path: "/faq",
  });
}

export default function FaqPage() {
  return (
    <SiteShell>
      <JsonLd data={faqSchema(faqs)} />
      <PageHero
        eyebrow="FAQ"
        title={
          <>
            Tez-tez verilən <span>suallar.</span>
          </>
        }
        lead="Giriş, borc hesablaması, müraciətlər və hesabatlar haqqında qısa cavablar."
        crumbs={[{ label: "FAQ" }]}
      />
      <Faq />
      <Closing />
    </SiteShell>
  );
}
