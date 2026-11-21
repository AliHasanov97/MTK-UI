"use client";

import { useTranslations } from "next-intl";

/**
 * Panel cədvəlləri üçün yeganə səhifələmə komponenti.
 *
 * Əvvəl hər view öz `<div className="panel-pagination">` blokunu əl ilə yazırdı
 * (bax: KOD-TEKRARI.md, Faza 2). Yeni səhifədə bu komponent import olunur.
 *
 *   <Pagination page={page} pageCount={pageCount} onChange={setPage} />
 *   <Pagination page={page} pageCount={pages} totalCount={total} onChange={setPage} />
 */
export function Pagination({
  page,
  pageCount,
  totalCount,
  onChange,
  label,
}: {
  /** 1-dən başlayan cari səhifə (API 0-dan sayırsa, çağıran tərəf çevirir). */
  page: number;
  pageCount: number;
  /** Verilərsə standart mətnə qeyd sayı əlavə olunur. */
  totalCount?: number;
  onChange: (page: number) => void;
  /** Standart "Səhifə n/m" mətnini əvəz edən sətir. */
  label?: React.ReactNode;
}) {
  const t = useTranslations("panel.ui");
  const pages = Math.max(1, pageCount);
  const defaultLabel =
    totalCount != null
      ? t("pageOfTotal", { page, pages, count: totalCount })
      : t("pageOf", { page, pages });

  return (
    <div className="panel-pagination">
      <span>{label ?? defaultLabel}</span>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="panel-btn panel-btn-sm"
          disabled={page <= 1}
          onClick={() => onChange(Math.max(1, page - 1))}
        >
          {t("prev")}
        </button>
        <button
          type="button"
          className="panel-btn panel-btn-sm"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          {t("next")}
        </button>
      </div>
    </div>
  );
}
