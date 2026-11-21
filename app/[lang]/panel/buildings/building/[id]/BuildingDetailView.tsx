"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCanDoEverything } from "../../../../lib/auth/roles";
import {
  getBuilding,
  listApartmentsByBuilding,
  type Apartment,
  type Building,
} from "../../../../lib/api/buildings";
import { ApartmentTypesModal } from "../../list/ApartmentTypesModal";
import { CreateApartmentModal } from "../../list/CreateApartmentModal";
import { BuildingSchemeModal, fetchDebtByApartment } from "./BuildingScheme";
import { useErrorMessages } from "../../../shared/errors";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";
import { ApartmentsSection } from "./ApartmentsSection";
import { BuildingHero } from "./BuildingHero";

/** Bina detalı — yalnız data, əməliyyatlar və kompozisiya. */
export function BuildingDetailView({ buildingId }: { buildingId: string }) {
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const canManage = useCanDoEverything();
  const [building, setBuilding] = useState<Building | null>(null);
  const [allApartments, setAllApartments] = useState<Apartment[] | null>(null);
  const [debtByApartment, setDebtByApartment] = useState<Map<string, number> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [showScheme, setShowScheme] = useState(false);
  const [showTypes, setShowTypes] = useState(false);
  const [showCreateApartment, setShowCreateApartment] = useState(false);

  useEffect(() => {
    if (!authToken) return;
    Promise.all([getBuilding(authToken, buildingId), listApartmentsByBuilding(authToken, buildingId)])
      .then(([b, apartments]) => {
        setBuilding(b);
        setAllApartments(apartments);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, buildingId, reloadKey]);

  const apartmentIds = allApartments?.map((a) => a.id) ?? null;
  const apartmentIdsKey = apartmentIds ? apartmentIds.join(",") : null;

  useEffect(() => {
    if (!authToken || apartmentIdsKey === null) return;
    fetchDebtByApartment(authToken, apartmentIdsKey === "" ? [] : apartmentIdsKey.split(","))
      .then(setDebtByApartment)
      .catch(() => setDebtByApartment(new Map()));
  }, [authToken, apartmentIdsKey]);

  if (!authToken) return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!building || !allApartments) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  return (
    <div className="owner-dashboard">
      <Link className="owner-back-link" href="/panel/buildings/list">
        ← {t("backToBuildings")}
      </Link>

      <BuildingHero
        building={building}
        allApartments={allApartments}
        debtByApartment={debtByApartment}
        canManage={canManage}
        onShowScheme={() => setShowScheme(true)}
        onShowTypes={() => setShowTypes(true)}
        onCreateApartment={() => setShowCreateApartment(true)}
      />

      <ApartmentsSection
        accessToken={authToken}
        buildingId={buildingId}
        allApartments={allApartments}
        debtByApartment={debtByApartment}
        reloadKey={reloadKey}
      />

      {showScheme && (
        <BuildingSchemeModal
          building={building}
          apartments={allApartments}
          debtByApartment={debtByApartment}
          onClose={() => setShowScheme(false)}
        />
      )}

      {showTypes && <ApartmentTypesModal building={building} onClose={() => setShowTypes(false)} />}

      {showCreateApartment && (
        <CreateApartmentModal
          building={building}
          onClose={() => setShowCreateApartment(false)}
          onSaved={() => setReloadKey((k) => k + 1)}
        />
      )}
    </div>
  );
}
