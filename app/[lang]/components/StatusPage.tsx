import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { STATUS_PAGE_CSS } from "./statusPageStyles";

/** 404 / 500 kimi tam səhifəlik status ekranı (server və client komponentlərində işləyir). */
export function StatusPage({
  code,
  title,
  text,
  brand,
  digest,
  digestLabel = "Xəta kodu",
  children,
  extra,
}: {
  code: string;
  title: string;
  text: string;
  brand: string;
  /** Xəta kodu (Next.js digest) — dəstəyə göndərmək üçün */
  digest?: string;
  /** "Xəta kodu" etiketinin tərcüməsi */
  digestLabel?: string;
  /** Düymələr */
  children: ReactNode;
  /** Düymələrin altında əlavə məzmun (məs: faydalı keçidlər) */
  extra?: ReactNode;
}) {
  return (
    <>
      <style>{STATUS_PAGE_CSS}</style>
      <main className="sp">
      <div className="sp-glow" aria-hidden="true" />
      <div className="sp-card">
        <div className="sp-brand">
          <Logo name={brand} href="/" />
        </div>
        <div className="sp-code" aria-hidden="true">
          {code}
        </div>
        <h1>{title}</h1>
        <p className="sp-text">{text}</p>
        <div className="sp-actions">{children}</div>
        {digest && (
          <p className="sp-digest">
            {digestLabel}: <code>{digest}</code>
          </p>
        )}
        {extra}
      </div>
      </main>
    </>
  );
}
