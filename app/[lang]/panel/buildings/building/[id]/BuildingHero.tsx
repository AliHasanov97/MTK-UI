"use client";

import { useTranslations } from "next-intl";
import type { Apartment, Building } from "../../../../lib/api/buildings";
import { usePanelFormat } from "../../../shared/format";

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
  const t = useTranslations("panel.buildings");
  const fmt = usePanelFormat();
  const ownedCount = allApartments.filter((a) => a.currentOwner).length;
  const totalArea = allApartments.reduce((sum, a) => sum + a.areaSquareMeters, 0);
  const debts = [...(debtByApartment?.values() ?? [])];
  const totalDebt = debts.reduce((sum, d) => sum + d, 0);
  const debtorCount = debts.filter((d) => d > 0.005).length;
  const statusLabel = t.has(`status.${building.status}`) ? t(`status.${building.status}`) : building.status;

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
          <span className="panel-role-tag">{statusLabel}</span>
          <button type="button" className="panel-btn panel-btn-sm" onClick={onShowScheme}>
            {t("buildingHero.scheme")}
          </button>
          {canManage && (
            <>
              <button type="button" className="panel-btn panel-btn-sm" onClick={onShowTypes}>
                {t("buildingHero.apartmentTypes")}
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm panel-btn-primary"
                onClick={onCreateApartment}
              >
                {t("buildingHero.addApartment")}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="owner-hero-stats">
        <div className="owner-hero-stat">
          <span className="owner-stat-label">{t("buildingHero.apartmentsStat")}</span>
          <strong>{allApartments.length}</strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">{t("buildingHero.ownedVacant")}</span>
          <strong>
            {ownedCount} / {allApartments.length - ownedCount}
          </strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">{t("buildingHero.totalArea")}</span>
          <strong>{fmt.quantity(totalArea)} m²</strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">{t("buildingHero.openDebt")}</span>
          <strong className={totalDebt > 0.005 ? "vendor-value-danger" : ""}>
            {debtByApartment ? fmt.money(totalDebt) : "…"}
          </strong>
        </div>
        <div className="owner-hero-stat">
          <span className="owner-stat-label">{t("buildingHero.debtorApartments")}</span>
          <strong>{debtByApartment ? debtorCount : "…"}</strong>
        </div>
      </div>
    </div>
  );
}
