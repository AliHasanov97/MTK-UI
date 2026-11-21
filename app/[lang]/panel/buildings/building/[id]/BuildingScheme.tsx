"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  QueryComparisonType,
  listApartmentsByBuilding,
  type Apartment,
  type Building,
} from "../../../../lib/api/buildings";
import { searchCharges } from "../../../../lib/api/payments";
import { Modal } from "../../../Modal";
import { usePanelFormat } from "../../../shared/format";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";

// Open charges for the whole building are summed client-side (there is no
// building-level debt report), so they are fetched in one large page.
const CHARGE_FETCH_SIZE = 2000;

/**
 * Outstanding debt per apartment, from the open (Unpaid=0 / PartiallyPaid=1)
 * charges of the given apartments. Paid=2 and Cancelled=3 aren't debt.
 */
export async function fetchDebtByApartment(accessToken: string, apartmentIds: string[]) {
  const debt = new Map<string, number>();
  if (apartmentIds.length === 0) return debt;
  const res = await searchCharges(accessToken, {
    filters: [
      { columnName: "ApartmentId", comparison: QueryComparisonType.In, value: apartmentIds },
      { columnName: "Status", comparison: QueryComparisonType.NotEquals, value: 2 },
      { columnName: "Status", comparison: QueryComparisonType.NotEquals, value: 3 },
    ],
    page: 0,
    pageSize: CHARGE_FETCH_SIZE,
  });
  for (const c of res.charges) {
    if (!c.apartmentId) continue;
    debt.set(c.apartmentId, (debt.get(c.apartmentId) ?? 0) + (c.amount - c.paidAmount));
  }
  return debt;
}

type Mode = "ownership" | "debt" | "rooms";

type Category = {
  key: string;
  label: string;
  /** Window light class — the actual colors live in the .bview-win--* CSS. */
  light: string;
};

const MODE_KEYS: Mode[] = ["ownership", "debt", "rooms"];
const ROOM_LIGHTS = ["warm", "blue", "violet", "teal", "rose", "amber"];

const byNumber = (a: Apartment, b: Apartment) =>
  a.apartmentNumber.localeCompare(b.apartmentNumber, undefined, { numeric: true });

/**
 * The building as an evening facade: one window per apartment, floors stacked
 * top to bottom, apartments in number order. In "Sahiblik" owned apartments
 * have their lights on and vacant ones are dark, so occupancy reads at a glance.
 * Opens as a modal; loads its own data unless the caller already has it.
 */
export function BuildingSchemeModal({
  building,
  apartments: preloadedApartments,
  debtByApartment: preloadedDebt,
  onClose,
}: {
  building: Building;
  apartments?: Apartment[];
  debtByApartment?: Map<string, number> | null;
  onClose: () => void;
}) {
  const t = useTranslations("panel.buildings");
  const authToken = useAccessToken();
  const [loadedApartments, setLoadedApartments] = useState<Apartment[] | null>(null);
  const [loadedDebt, setLoadedDebt] = useState<Map<string, number> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preloadedApartments || !authToken) return;
    const accessToken = authToken;
    listApartmentsByBuilding(accessToken, building.id)
      .then((apartments) => {
        setLoadedApartments(apartments);
        return fetchDebtByApartment(accessToken, apartments.map((a) => a.id))
          .then(setLoadedDebt)
          .catch(() => setLoadedDebt(new Map()));
      })
      .catch(() => setError(t("scheme.loadFailed")));
  }, [authToken, building.id, preloadedApartments, t]);

  const apartments = preloadedApartments ?? loadedApartments;
  const debtByApartment = preloadedApartments ? (preloadedDebt ?? null) : loadedDebt;

  return (
    <Modal title={t("scheme.title", { building: building.name })} onClose={onClose} wide>
      {error ? (
        <p className="form-error">{error}</p>
      ) : !apartments ? (
        <p className="panel-page-lead">{t("scheme.loading")}</p>
      ) : apartments.length === 0 ? (
        <p className="panel-page-lead">{t("scheme.empty")}</p>
      ) : (
        <BuildingView apartments={apartments} debtByApartment={debtByApartment} />
      )}
    </Modal>
  );
}

function BuildingView({
  apartments,
  debtByApartment,
}: {
  apartments: Apartment[];
  debtByApartment: Map<string, number> | null;
}) {
  const t = useTranslations("panel.buildings");
  const fmt = usePanelFormat();
  const [mode, setMode] = useState<Mode>("ownership");
  const [focus, setFocus] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const debtOf = (a: Apartment) => debtByApartment?.get(a.id) ?? 0;
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);
  const modeLabels: Record<Mode, string> = {
    ownership: t("scheme.modeOwnership"),
    debt: t("scheme.modeDebt"),
    rooms: t("scheme.modeRooms"),
  };

  // "Çox borc" is the top third of the apartments that owe anything, so the
  // split adapts to the building instead of relying on a fixed amount.
  const positiveDebts = apartments
    .map(debtOf)
    .filter((d) => d > 0.005)
    .sort((a, b) => a - b);
  const highThreshold = positiveDebts.length > 0 ? positiveDebts[Math.floor((positiveDebts.length * 2) / 3)] : 0;
  const lowDebt: Category = {
    key: "low",
    label:
      positiveDebts.length > 0
        ? t("scheme.debtBelow", { amount: fmt.money(highThreshold) })
        : t("scheme.categoryLowDebt"),
    light: "amber",
  };
  const highDebt: Category = {
    key: "high",
    label:
      positiveDebts.length > 0
        ? t("scheme.debtAtLeast", { amount: fmt.money(highThreshold) })
        : t("scheme.categoryHighDebt"),
    light: "red",
  };
  const owned: Category = { key: "owned", label: t("scheme.categoryOwned"), light: "warm" };
  const vacant: Category = { key: "vacant", label: t("scheme.categoryVacant"), light: "off" };
  const noDebt: Category = { key: "none", label: t("scheme.categoryNoDebt"), light: "green" };

  const roomCounts = [...new Set(apartments.map((a) => a.roomCount))].sort((a, b) => a - b);
  const roomCategories = roomCounts.map(
    (count, index): Category => ({
      key: `rooms-${count}`,
      label: t("roomsLabel", { count }),
      light: ROOM_LIGHTS[index % ROOM_LIGHTS.length],
    }),
  );

  function categoryOf(a: Apartment): Category {
    if (mode === "ownership") return a.currentOwner ? owned : vacant;
    if (mode === "debt") {
      const debt = debtOf(a);
      if (debt <= 0.005) return noDebt;
      return debt >= highThreshold ? highDebt : lowDebt;
    }
    return roomCategories[roomCounts.indexOf(a.roomCount)];
  }

  const categories =
    mode === "ownership" ? [owned, vacant] : mode === "debt" ? [noDebt, lowDebt, highDebt] : roomCategories;
  const counts = new Map<string, number>();
  for (const a of apartments) {
    const key = categoryOf(a).key;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const floors = [...new Set(apartments.map((a) => a.floor))].sort((a, b) => b - a);
  const unitsByFloor = new Map(
    floors.map((floor) => [floor, apartments.filter((a) => a.floor === floor).sort(byNumber)]),
  );
  // Every floor gets the same number of window slots so the facade stays a
  // clean rectangle; floors with fewer apartments show plain wall in the rest.
  const columns = Math.max(...[...unitsByFloor.values()].map((units) => units.length));

  const ownedCount = apartments.filter((a) => a.currentOwner).length;
  const occupancy = Math.round((ownedCount / apartments.length) * 100);
  const totalDebt = apartments.reduce((sum, a) => sum + debtOf(a), 0);
  const selected = apartments.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="bview">
      <div className="bview-scene">
        <div className="bview-building" style={{ ["--bview-cols" as string]: columns }}>
          <div className="bview-roof" aria-hidden="true">
            <span className="bview-roof-cap" />
          </div>
          {floors.map((floor) => {
            const units = unitsByFloor.get(floor) ?? [];
            return (
              <div key={floor} className="bview-floor">
                <span className="bview-floor-label">{floor}</span>
                <div className="bview-windows">
                  {units.map((a) => {
                    const category = categoryOf(a);
                    const dimmed = focus !== null && focus !== category.key;
                    const debt = debtOf(a);
                    const windowTitle = [
                      t("scheme.windowTitle", {
                        number: a.apartmentNumber,
                        rooms: a.roomCount,
                        area: a.areaSquareMeters,
                      }),
                      a.currentOwner ? a.currentOwner.name : t("scheme.windowVacant"),
                      debt > 0.005 ? t("scheme.windowDebt", { amount: fmt.money(debt) }) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <button
                        key={a.id}
                        type="button"
                        className={`bview-win bview-win--${category.light}${selectedId === a.id ? " selected" : ""}${
                          dimmed ? " dimmed" : ""
                        }`}
                        title={windowTitle}
                        aria-label={t("scheme.windowAria", { number: a.apartmentNumber })}
                        aria-pressed={selectedId === a.id}
                        onClick={() => setSelectedId((current) => (current === a.id ? null : a.id))}
                      >
                        <span className="bview-win-number">{a.apartmentNumber}</span>
                      </button>
                    );
                  })}
                  {Array.from({ length: columns - units.length }).map((_, index) => (
                    <span key={`wall-${index}`} className="bview-wall" aria-hidden="true" />
                  ))}
                </div>
              </div>
            );
          })}
          <div className="bview-ground-floor" aria-hidden="true">
            <span className="bview-floor-label" />
            <div className="bview-entrance">
              <span className="bview-canopy" />
              <span className="bview-door" />
            </div>
          </div>
        </div>
        <div className="bview-street" aria-hidden="true">
          <span className="bview-tree" />
          <span className="bview-tree bview-tree--small" />
          <span className="bview-tree bview-tree--right" />
        </div>
      </div>

      <aside className="bview-aside">
        <div className="ledger-segmented bview-modes" role="group" aria-label={t("scheme.modeAria")}>
          {MODE_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              className={mode === key ? "active" : ""}
              disabled={key === "debt" && debtByApartment === null}
              onClick={() => {
                setMode(key);
                setFocus(null);
              }}
            >
              {modeLabels[key]}
            </button>
          ))}
        </div>

        <div className="bview-legend">
          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`bview-legend-item${focus === c.key ? " active" : ""}`}
              aria-pressed={focus === c.key}
              title={t("scheme.highlightOnly")}
              onClick={() => setFocus((current) => (current === c.key ? null : c.key))}
            >
              <span className={`bview-swatch bview-win--${c.light}`} />
              <span className="bview-legend-label">{c.label}</span>
              <strong>{counts.get(c.key) ?? 0}</strong>
            </button>
          ))}
        </div>

        <div className="bview-stat">
          <div className="bview-stat-head">
            <span>{t("scheme.occupancy")}</span>
            <strong>{t("percentOnly", { percent: occupancy })}</strong>
          </div>
          <div
            className="bview-meter"
            role="img"
            aria-label={t("scheme.occupancyAria", { owned: ownedCount, total: apartments.length })}
          >
            <span style={{ width: `${occupancy}%` }} />
          </div>
          <small>
            {t("scheme.occupancySummary", {
              owned: ownedCount,
              vacant: apartments.length - ownedCount,
              floors: floors.length,
            })}
          </small>
        </div>

        {debtByApartment && (
          <div className="bview-stat">
            <div className="bview-stat-head">
              <span>{t("openDebt")}</span>
              <strong className={totalDebt > 0.005 ? "vendor-value-danger" : "vendor-value-ok"}>
                {fmt.money(totalDebt)}
              </strong>
            </div>
            <small>{t("scheme.debtorsCount", { count: positiveDebts.length })}</small>
          </div>
        )}

        {selected ? (
          <div className="bview-detail">
            <div className="bview-detail-head">
              <strong>{t("scheme.selectedTitle", { number: selected.apartmentNumber })}</strong>
              <span className="panel-role-tag">{statusLabel(selected.status)}</span>
            </div>
            <dl>
              <div>
                <dt>{t("floor")}</dt>
                <dd>{selected.floor}</dd>
              </div>
              <div>
                <dt>{t("scheme.roomArea")}</dt>
                <dd>
                  {selected.roomCount} · {t("areaValue", { area: selected.areaSquareMeters })}
                </dd>
              </div>
              <div>
                <dt>{t("owner")}</dt>
                <dd>
                  {selected.currentOwner ? (
                    <Link className="owner-link" href={`/panel/buildings/owners/${selected.currentOwner.id}`}>
                      {selected.currentOwner.name}
                    </Link>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              {debtByApartment && (
                <div>
                  <dt>{t("debt")}</dt>
                  <dd className={debtOf(selected) > 0.005 ? "vendor-value-danger" : "vendor-value-ok"}>
                    {debtOf(selected) > 0.005 ? fmt.money(debtOf(selected)) : t("scheme.noDebt")}
                  </dd>
                </div>
              )}
            </dl>
            <Link className="panel-btn panel-btn-sm panel-btn-primary" href={`/panel/buildings/apartment/${selected.id}`}>
              {t("goToApartment")}
            </Link>
          </div>
        ) : (
          <p className="bview-hint">{t("scheme.hint")}</p>
        )}
      </aside>
    </div>
  );
}
