"use client";

export type DebtScope = "open" | "paid" | "all";

const SCOPES = [
  { value: "open", label: "Açıq borclar" },
  { value: "paid", label: "Ödənilib" },
  { value: "all", label: "Hamısı" },
] as const;

/** Borclar səhifəsinin axtarış + vəziyyət filtri kartı (yalnız props). */
export function DebtFilterCard({
  totalCount,
  search,
  onSearchChange,
  scope,
  onScopeChange,
}: {
  totalCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  scope: DebtScope;
  onScopeChange: (value: DebtScope) => void;
}) {
  return (
    <section className="debt-filter-card" aria-label="Borc axtarışı və filtrləri">
      <div className="debt-filter-title">
        <div>
          <h2>Borc siyahısı</h2>
          <p>{totalCount} haqq</p>
        </div>
        <input
          className="panel-search debt-search"
          placeholder="Sakin, mənzil/qaraj nömrəsi və ya dövr üzrə axtar"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <div className="debt-filter-options">
        <div className="ledger-segmented" role="group" aria-label="Borc vəziyyəti">
          {SCOPES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={scope === option.value}
              className={scope === option.value ? "active" : ""}
              onClick={() => onScopeChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
