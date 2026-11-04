"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCanDoEverything } from "../../../../lib/auth/roles";
import {
  getBuilding,
  listApartmentsByBuilding,
  type Apartment,
  type Building,
} from "../../../../lib/api/buildings";
import { ApartmentTypesModal } from "../../bina-siyahisi/ApartmentTypesModal";
import { CreateApartmentModal } from "../../bina-siyahisi/CreateApartmentModal";
import { BuildingSchemeModal, fetchDebtByApartment } from "./BuildingScheme";
import { errorMessage } from "../../../shared/errors";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";
import { ApartmentsSection } from "./ApartmentsSection";
import { BuildingHero } from "./BuildingHero";

/** Bina detalı — yalnız data, əməliyyatlar və kompozisiya. */
export function BuildingDetailView({ buildingId }: { buildingId: string }) {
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
        <h2>Məlumat alınmadı</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!building || !allApartments) {
    return <p className="panel-page-lead">Yüklənir…</p>;
  }

  return (
    <div className="owner-dashboard">
      <Link className="owner-back-link" href="/panel/binalar/bina-siyahisi">
        ← Binalara qayıt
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
