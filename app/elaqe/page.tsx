import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "../components/SiteShell";
import { PageHero } from "../components/PageHero";
import { Contact } from "../components/Sections";
import { Closing } from "../components/Closing";
import { getCompanyContactInfo } from "../lib/api/company";
import { pageMetadata } from "../lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const contact = await getCompanyContactInfo();
  // Telefon varsa SERP snippet-inə salırıq (yerli axtarış üçün güclü siqnal);
  // yoxdursa ümumi mətnlə kifayətlənirik.
  const description = contact.phone
    ? `Kooperativ idarəsi ilə əlaqə: ${contact.phone} · ${contact.email} · ${contact.address}. Sual və təklifləriniz üçün yazın və ya zəng edin.`
    : "Kooperativ idarəsi ilə əlaqə: e-poçt, ünvan və iş saatları. Sual, giriş tələbi və təkliflər üçün bizə yazın.";

  return pageMetadata({
    title: "Əlaqə",
    description,
    path: "/elaqe",
  });
}

export default function ContactPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="ƏLAQƏ"
        title={
          <>
            Bizimlə <span>əlaqə saxlayın.</span>
          </>
        }
        lead="Sualınız, giriş tələbiniz və ya təklifiniz varsa, yazın və ya zəng edin."
        crumbs={[{ label: "Əlaqə" }]}
      />

      <Contact />

      <section className="c-section">
        <div className="c-wrap">
          <div className="c-prose c-prose-card">
            <h2>Tez-tez müraciət səbəbləri</h2>
            <ul>
              <li>Sistemə giriş hesabı almaq — kooperativin idarəsinə yazın.</li>
              <li>
                Sistemdən istifadə ilə bağlı sual — əvvəlcə <Link href="/telimat">təlimata</Link> və{" "}
                <Link href="/faq">FAQ</Link>-a baxın.
              </li>
              <li>Borc və ödəniş məsələləri — panelin “Borclar” və “Tranzaksiyalar” bölməsində məlumat var.</li>
            </ul>
          </div>
        </div>
      </section>

      <Closing />
    </SiteShell>
  );
}
