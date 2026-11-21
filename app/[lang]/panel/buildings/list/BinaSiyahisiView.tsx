"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../lib/auth/roles";
import {
  listBuildings,
  searchApartments,
  type Apartment,
  type Building,
} from "../../../lib/api/buildings";
import { useCreatedByMap } from "../auditHooks";
import { fetchDebtByApartment } from "../building/[id]/BuildingScheme";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { CreateBuildingModal } from "./CreateBuildingModal";

// Every apartment is loaded once to work out the per-building counts below.
const APARTMENT_FETCH_SIZE = 5000;

type BuildingStats = { apartments: number; owned: number; debt: number; debtors: number };

export function BinaSiyahisiView() {
  const auth = useAuth();
  const router = useRouter();
  const t = useTranslations("panel.buildings");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const canManage = useCanDoEverything();
  const [buildings, setBuildings] = useState<Building[] | null>(null);
  const [apartments, setApartments] = useState<Apartment[] | null>(null);
  const [debtByApartment, setDebtByApartment] = useState<Map<string, number> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const createdBy = useCreatedByMap(auth.status === "authenticated" ? auth.accessToken : "", "Building");

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    listBuildings(auth.accessToken)
      .then((res) => {
        setBuildings(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth]);

  useEffect(() => {
    load();
  }, [load]);

  // The extra columns are a nice-to-have: if they fail the list still renders.
  useEffect(() => {
    if (auth.status !== "authenticated") return;
    const accessToken = auth.accessToken;
    searchApartments(accessToken, { pageSize: APARTMENT_FETCH_SIZE })
      .then((res) => {
        setApartments(res.items);
        return fetchDebtByApartment(accessToken, res.items.map((a) => a.id)).then(setDebtByApartment);
      })
      .catch(() => {
        setApartments((current) => current ?? []);
        setDebtByApartment((current) => current ?? new Map());
      });
  }, [auth]);

  if (auth.status !== "authenticated") return null;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{te("loadTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!buildings) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);

  const stats = new Map<string, BuildingStats>();
  for (const a of apartments ?? []) {
    const s = stats.get(a.building.id) ?? { apartments: 0, owned: 0, debt: 0, debtors: 0 };
    const debt = debtByApartment?.get(a.id) ?? 0;
    s.apartments += 1;
    if (a.currentOwner) s.owned += 1;
    if (debt > 0.005) {
      s.debt += debt;
      s.debtors += 1;
    }
    stats.set(a.building.id, s);
  }

  return (
    <div>
      <div className="panel-toolbar">
        <span style={{ flex: 1 }} />
        {canManage && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
            {t("buildingsList.newBuilding")}
          </button>
        )}
      </div>

      <div className="data-table-wrap">
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{tc("name")}</th>
                <th>{tc("address")}</th>
                <th className="vendor-th-amount">{t("apartment")}</th>
                <th>{t("scheme.occupancy")}</th>
                <th className="vendor-th-amount">{t("openDebt")}</th>
                <th>{tc("status")}</th>
                <th>{t("creator")}</th>
              </tr>
            </thead>
            <tbody>
              {buildings.length === 0 && (
                <tr>
                  <td colSpan={7}>{t("buildingsList.empty")}</td>
                </tr>
              )}
              {buildings.map((b) => {
                const s = stats.get(b.id);
                const occupancy = s && s.apartments > 0 ? Math.round((s.owned / s.apartments) * 100) : 0;
                return (
                  <tr
                    key={b.id}
                    className="data-table-row-clickable"
                    title={t("buildingsList.rowTitle")}
                    onClick={() => router.push(`/panel/buildings/building/${b.id}`)}
                  >
                    <td className="vendor-cell-vendor">
                      <Link
                        className="owner-link"
                        href={`/panel/buildings/building/${b.id}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        {b.name}
                      </Link>
                      {b.description && <span className="vendor-cell-sub">{b.description}</span>}
                    </td>
                    <td>{b.fullAddress}</td>
                    <td className="vendor-amount">{apartments ? (s?.apartments ?? 0) : "…"}</td>
                    <td>
                      {!apartments ? (
                        "…"
                      ) : !s ? (
                        tc("emptyValue")
                      ) : (
                        <div className="bina-occupancy">
                          <div className="bview-meter" aria-hidden="true">
                            <span style={{ width: `${occupancy}%` }} />
                          </div>
                          <span>
                            <strong>{t("percentOnly", { percent: occupancy })}</strong> ·{" "}
                            {t("buildingsList.occupancyShort", {
                              owned: s.owned,
                              vacant: s.apartments - s.owned,
                            })}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="vendor-amount">
                      {!debtByApartment ? (
                        "…"
                      ) : s && s.debt > 0.005 ? (
                        <>
                          <strong className="vendor-value-danger">{fmt.money(s.debt)}</strong>
                          <span className="vendor-cell-sub">
                            {t("buildingsList.debtorsCount", { count: s.debtors })}
                          </span>
                        </>
                      ) : (
                        <span className="vendor-value-ok">{t("buildingsList.noDebt")}</span>
                      )}
                    </td>
                    <td>
                      <span className="panel-role-tag">{statusLabel(b.status)}</span>
                    </td>
                    <td>{createdBy[b.id] ?? tc("emptyValue")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <CreateBuildingModal
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}
    </div>
  );
}
