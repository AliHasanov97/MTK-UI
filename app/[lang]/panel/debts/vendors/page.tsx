import { redirect } from "@/i18n/navigation";

// Tədarükçü borcları indi «Tədarükçülər» səhifəsinin «Borclar» seqmentindədir.
export default async function TedarukcuBorclarPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  redirect({ href: "/panel/vendors", locale: lang });
}
