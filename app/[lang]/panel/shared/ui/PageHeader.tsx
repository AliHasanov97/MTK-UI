"use client";

import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";

/**
 * Səhifə başlığı: eyebrow? + geri link? + h1 + təsvir + sağ blok.
 * Əvvəl 17 yerdə eyni `<div className="panel-page-head"><div>…` markup
 * təkrarlanırdı (bax: KOMPONENTLESDIRME.md, Mərhələ 1b).
 *
 *   <PageHeader title="Anbar" actions={<span className="ledger-badge">Anbar</span>}>
 *     Materialların real vaxt qalıqları.
 *   </PageHeader>
 */
export function PageHeader({
  title,
  eyebrow,
  back,
  actions,
  className,
  children,
}: {
  title: ReactNode;
  /** Başlığın üstündəki kiçik böyük hərfli etiket. */
  eyebrow?: ReactNode;
  /** Başlığın üstündəki geri link. */
  back?: { href: string; label: string };
  /** Sağ tərəfdəki düymə/nişan bloku. */
  actions?: ReactNode;
  /** `panel-page-head`-ə əlavə sinif (məs. `debt-page-heading`). */
  className?: string;
  /** Təsvir (`panel-page-lead`). */
  children?: ReactNode;
}) {
  return (
    <div className={className ? `panel-page-head ${className}` : "panel-page-head"}>
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        {back && (
          <Link className="owner-link" href={back.href}>
            {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {children && <p className="panel-page-lead">{children}</p>}
      </div>
      {actions}
    </div>
  );
}
