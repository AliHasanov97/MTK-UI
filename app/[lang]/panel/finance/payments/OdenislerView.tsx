"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCanPay } from "../../../lib/auth/roles";
import { getOwnerById, type Owner, type OwnerListItem } from "../../../lib/api/owners";
import { type GarageTypeKey } from "../../../lib/api/garages";
import { type Apartment } from "../../../lib/api/buildings";
import { getChargesByOwner, getPaymentsByOwner, type ChargeResponse, type PaymentResponse, type PropertyTypeKey } from "../../../lib/api/payments";
import { OwnerPicker } from "../../buildings/OwnerPicker";
import { ApartmentPicker } from "../../buildings/ApartmentPicker";
import { PaymentForm, PaymentsTable } from "../../shared/finance";
import { useErrorMessages } from "../../shared/errors";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { Segments } from "../../shared/ui/Segments";

// Encodes which property (if any) the payment should target, as a single
// <select> value: "" = general/untargeted, "apartment:<id>" / "garage:<id>" otherwise.
function encodeTarget(type: PropertyTypeKey, id: string) {
  return `${type.toLowerCase()}:${id}`;
}

function decodeTarget(value: string): { propertyId: string | null; propertyType: PropertyTypeKey | null } {
  if (!value) return { propertyId: null, propertyType: null };
  const [kind, id] = value.split(":");
  return { propertyId: id, propertyType: kind === "apartment" ? "Apartment" : "Garage" };
}

export function OdenislerView() {
  const t = useTranslations("panel.finance.payments");
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const canPay = useCanPay();
  const [searchMode, setSearchMode] = useState<"owner" | "apartment">("owner");
  const [selectedOwner, setSelectedOwner] = useState<OwnerListItem | null>(null);
  const [selectedApartment, setSelectedApartment] = useState<Apartment | null>(null);
  const [ownerDetail, setOwnerDetail] = useState<Owner | null>(null);
  const [target, setTarget] = useState("");
  const [recent, setRecent] = useState<PaymentResponse[]>([]);
  const [ownerCharges, setOwnerCharges] = useState<ChargeResponse[]>([]);
  const [error, setError] = useState<string | null>(null);

  const searchModes = [
    { value: "owner", label: t("searchByOwner") },
    { value: "apartment", label: t("searchByApartment") },
  ] as const;

  function switchSearchMode(mode: "owner" | "apartment") {
    setSearchMode(mode);
    setSelectedOwner(null);
    setSelectedApartment(null);
    setTarget("");
    setError(null);
  }

  function handleOwnerPicked(owner: OwnerListItem | null) {
    setSelectedOwner(owner);
    setTarget("");
  }

  // Mənzil seçiləndə onun cari sahibini tapıb həmin sahibi seçilmiş kimi
  // qeyd edir və "Hədəf" seçimini birbaşa bu mənzilə yönəldir — sahibi
  // axtarıb sonra mənzili siyahıdan seçməyə ehtiyac qalmır.
  function handleApartmentPicked(apartment: Apartment | null) {
    setSelectedApartment(apartment);
    if (!apartment) {
      setSelectedOwner(null);
      setTarget("");
      return;
    }
    if (!apartment.currentOwner) {
      setSelectedOwner(null);
      setTarget("");
      setError(t("noOwner"));
      return;
    }
    if (!authToken) return;
    getOwnerById(authToken, apartment.currentOwner.id)
      .then((owner) => {
        setSelectedOwner(owner);
        setTarget(encodeTarget("Apartment", apartment.id));
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }

  const loadRecent = useCallback(
    (ownerId: string) => {
      if (!authToken) return;
      getPaymentsByOwner(authToken, ownerId)
        .then((payments) => setRecent(payments.slice(0, 10)))
        .catch((err) => setError(errorMessage(err)));
    },
    [authToken, errorMessage],
  );

  useEffect(() => {
    if (!authToken || !selectedOwner) {
      Promise.resolve().then(() => {
        setOwnerDetail(null);
        setRecent([]);
      });
      return;
    }
    getOwnerById(authToken, selectedOwner.id)
      .then((res) => {
        setOwnerDetail(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
    loadRecent(selectedOwner.id);
    // Qalıq borc həddi üçün sahibin bütün haqqları (hər əmlaka düşən hissəsi ayrıca hesablanır).
    getChargesByOwner(authToken, selectedOwner.id)
      .then(setOwnerCharges)
      .catch(() => setOwnerCharges([]));
  }, [authToken, selectedOwner, loadRecent, errorMessage]);

  if (!authToken) return null;

  const { propertyId, propertyType } = decodeTarget(target);

  // Əmlak seçilibsə, həmin əmlakın qalıq borcu ödənişin yuxarı həddidir (avans
  // yalnız ümumi sahib ödənişində mümkündür — backend də bunu təsdiqləyir).
  const targetedDebt = propertyId
    ? ownerCharges
        .filter((c) => c.apartmentId === propertyId || c.garageId === propertyId)
        .reduce((sum, c) => sum + (c.amount - c.paidAmount), 0)
    : 0;

  return (
    <div className="panel-page">
      <h1>{t("title")}</h1>
      <p className="panel-page-lead">{t("lead")}</p>

      {error && <p className="form-error">{error}</p>}

      <section className="panel-card owner-section-card">
        <h4>{t("searchTitle")}</h4>
        <Segments
          label={t("searchModeLabel")}
          value={searchMode}
          onChange={switchSearchMode}
          options={searchModes}
        />
        {searchMode === "owner" ? (
          <OwnerPicker selected={selectedOwner} onSelect={handleOwnerPicked} />
        ) : (
          <ApartmentPicker selected={selectedApartment} onSelect={handleApartmentPicked} />
        )}
      </section>

      {selectedOwner && ownerDetail && (
        <>
          {canPay && (
            <section className="panel-card owner-section-card">
              <h4>{t("paymentTitle")}</h4>
              <div className="form-field">
                <label htmlFor="pay-target">{t("target")}</label>
                <select id="pay-target" value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">{t("targetGeneral")}</option>
                  {ownerDetail.apartments.map((a) => (
                    <option key={a.id} value={encodeTarget("Apartment", a.id)}>
                      {t("apartmentOption", { number: a.apartmentNumber, building: a.building.name })}
                    </option>
                  ))}
                  {ownerDetail.garages.map((g) => (
                    <option key={g.id} value={encodeTarget("Garage", g.id)}>
                      {t("garageOption", {
                        number: g.garageNumber,
                        type: t.has(`garageType.${g.type}`) ? t(`garageType.${g.type as GarageTypeKey}`) : g.type,
                      })}
                    </option>
                  ))}
                </select>
              </div>
              <PaymentForm
                accessToken={authToken}
                ownerId={selectedOwner.id}
                propertyId={propertyId}
                propertyType={propertyType}
                suggestedAmount={propertyId ? Math.max(0, targetedDebt) : 0}
                onSaved={() => loadRecent(selectedOwner.id)}
              />
            </section>
          )}

          <PaymentsTable
            accessToken={authToken}
            payments={recent}
            title={t("recentPayments", { name: ownerDetail.fullName })}
          />
          <p className="panel-page-lead" style={{ marginTop: -8 }}>
            {t.rich("historyHint", {
              link: (chunks) => (
                <Link className="owner-link" href={`/panel/buildings/owners/${selectedOwner.id}`}>
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </>
      )}
    </div>
  );
}
