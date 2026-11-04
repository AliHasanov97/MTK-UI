"use client";

import type { Apartment, Building } from "../../../../lib/api/buildings";
import { formatMoney } from "../../../shared/format";

const money = new Intl.NumberFormat("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Bina səhifəsinin başlıq kartı: ünvan, əməliyyat düymələri və statistika. */
export function BuildingHero({
  building,
  allApartments,
  debtByApartment,
  canManage,
  onShowScheme,
  onShowTypes,
  onCreateApartment,
}: {
  building: Building;
  allApartments: Apartment[];
  debtByApartment: Map<string, number> | null;
  canManage: boolean;
  onShowScheme: () => void;
  onShowTypes: () => void;
  onCreateApartment: () => void;
}) {
  const ownedCount = allApartments.filter((a) => a.currentOwner).length;
  const totalArea = allApartments.reduce((sum, a) => sum + a.areaSquareMeters, 0);
  const debts = [...(debtByApartment?.values() ?? [])];
  const totalDebt = debts.reduce((sum, d) => sum + d, 0);
  const debtorCount = debts.filter((d) => d > 0.005).length;

  return (
    <div className="owner-hero">
      <div className="owner-hero-top">
        <div className="owner-avatar">▦</div>
        <div className="owner-hero-body">
          <h2>{building.name}</h2>
          <div className="owner-hero-meta">
            <span>{building.fullAddress}</span>
            {building.description && <span>{building.description}</span>}
          </div>
        </div>
        <div className="bina-actions">
          <span className="panel-role-tag">{building.status}</span>
          <button type="button" className="panel-btn panel-btn-sm" onClick={onShowScheme}>
            Sxem
          </button>
          {canManage && (
            <>
              <button type="button" className="panel-btn panel-btn-sm" onClick={onShowTypes}>
                Mənzil tipləri
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm panel-btn-primary"
                onClick={onCreateApartment}
              >
                + Mənzil
              </button>
            </>
          )}
        </div>
      </div>
      <div className="owner-hero-stats">
        <div className="owner-hero-stat">
          <span className="owner-stat-label">Mənzil</span>
          <strong>{allApartments.length}</strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">Sahibli / boş</span>
          <strong>
            {ownedCount} / {allApartments.length - ownedCount}
          </strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">Ümumi sahə</span>
          <strong>{money.format(totalArea)} m²</strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">Açıq borc</span>
          <strong className={totalDebt > 0.005 ? "vendor-value-danger" : ""}>
            {debtByApartment ? formatMoney(totalDebt) : "…"}
          </strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">Borclu mənzil</span>
          <strong>{debtByApartment ? debtorCount : "…"}</strong>
        </div>
      </div>
    </div>
  );
}
