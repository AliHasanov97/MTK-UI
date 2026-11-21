import type { Metadata } from "next";
import { SiteShell } from "./components/SiteShell";
import { Hero } from "./components/Hero";
import { Modules } from "./components/Modules";
import { PromoVideo } from "./components/PromoVideo";
import { Flow } from "./components/Flow";
import { AndroidApp } from "./components/AndroidApp";
import { Closing } from "./components/Closing";
import { LatestNews, Residents } from "./components/Sections";

// Başlıq və təsvir kök layout-dan gəlir; burada yalnız canonical və hreflang
// cütləri sabitlənir. `alternates` kök layout-da verilmir — o, bütün alt
// səhifələrə miras qalıb onları ana səhifəyə canonical edərdi (bax: SEO.md, §4).
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    alternates: {
      canonical: `/${lang}`,
      languages: { az: "/az", ru: "/ru", "x-default": "/az" },
    },
  };
}

export default function Home() {
  return (
    <SiteShell>
      <Hero />
      <Modules />
      <PromoVideo />
      <Residents />
      <Flow />
      <AndroidApp />
      <LatestNews />
      <Closing />
    </SiteShell>
  );
}
