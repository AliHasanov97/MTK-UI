"use client";

/**
 * Panel cədvəlləri üçün yeganə səhifələmə komponenti.
 *
 * Əvvəl hər view öz `<div className="panel-pagination">` blokunu əl ilə yazırdı
 * (bax: KOD-TEKRARI.md, Faza 2). Yeni səhifədə bu komponent import olunur.
 *
 *   <Pagination page={page} pageCount={pageCount} onChange={setPage} />
 *   <Pagination page={page} pageCount={pages} onChange={setPage}
 *     label={<>Cəmi {total} qeyd — səhifə {page}/{pages}</>} />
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
  /** Verilərsə standart mətnə "· N qeyd" əlavə olunur. */
  totalCount?: number;
  onChange: (page: number) => void;
  /** Standart "Səhifə n/m" mətnini əvəz edən sətir. */
  label?: React.ReactNode;
}) {
  const pages = Math.max(1, pageCount);
  const defaultLabel = `Səhifə ${page}/${pages}${
    totalCount != null ? ` · ${totalCount} qeyd` : ""
  }`;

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
          Əvvəlki
        </button>
        <button
          type="button"
          className="panel-btn panel-btn-sm"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          Növbəti
        </button>
      </div>
    </div>
  );
}
