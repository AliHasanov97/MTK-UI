"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useCanDoEverything } from "../../../lib/auth/roles";
import { type GarageTypeKey } from "../../../lib/api/garages";
import {
  createRate,
  getCurrentRates,
  rateTypeFromOrdinal,
  type RateResponse,
  type RateTypeKey,
} from "../../../lib/api/payments";
import { Modal } from "../../Modal";
import { useCreatedByMap } from "../../shared/finance";
import { DateInput } from "../../../components/DateInput";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { FormActions } from "../../shared/ui/FormActions";

// Manual is a snapshot-only marker used for one-off charges (see Charge.RateType) —
// it isn't a subscribable rate an admin configures, so it's left out of the form.
const CREATABLE_RATE_TYPES: RateTypeKey[] = ["PerSquareMeter", "FixedGarage"];
const GARAGE_TYPES: GarageTypeKey[] = ["OpenParking", "CoveredGarage", "Storage"];

type RateGroup = {
  key: string;
  current: RateResponse | null;
  upcoming: RateResponse[];
  // Older rates, newest first.
  history: RateResponse[];
};

function rateKey(rate: RateResponse): string {
  return `${rateTypeFromOrdinal(rate.rateType)}:${rate.garageType ?? ""}`;
}

function groupRates(rates: RateResponse[]): RateGroup[] {
  const now = new Date().toISOString();
  const byKey = new Map<string, RateResponse[]>();
  for (const r of rates) {
    const list = byKey.get(rateKey(r));
    if (list) list.push(r);
    else byKey.set(rateKey(r), [r]);
  }
  return Array.from(byKey.entries())
    .map(([key, list]) => {
      const sorted = [...list].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
      const upcoming = sorted.filter((r) => r.effectiveFrom > now);
      const past = sorted.filter((r) => r.effectiveFrom <= now);
      return { key, current: past[0] ?? null, upcoming, history: past.slice(1) };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

function RateCard({ group, createdBy }: { group: RateGroup; createdBy: Record<string, string> }) {
  const t = useTranslations("panel.finance.tariffs");
  const fmt = usePanelFormat();
  const head = group.current ?? group.upcoming[group.upcoming.length - 1];
  if (!head) return null;

  const headRateType = rateTypeFromOrdinal(head.rateType);
  const garageTypeLabel = (rate: RateResponse) => {
    if (rate.garageType === null) return t("allGarageTypes");
    const key = GARAGE_TYPES[rate.garageType];
    return key && t.has(`garageTypes.${key}`) ? t(`garageTypes.${key}`) : "—";
  };
  const label =
    headRateType === "FixedGarage"
      ? t("garageLabel", { type: garageTypeLabel(head) })
      : t("apartmentLabel");
  const unit = headRateType === "FixedGarage" ? t("unitGarage") : t("unitM2");

  // A rate is in force until the next-newer rate starts.
  const timeline = [...group.upcoming, ...(group.current ? [group.current] : []), ...group.history];

  return (
    <div className="panel-card">
      <h3>{label}</h3>
      {group.current ? (
        <>
          <p style={{ fontSize: 26, fontWeight: 700, color: "var(--ink)", margin: "4px 0 2px" }}>
            {fmt.money(group.current.amount)} <span style={{ fontSize: 13, fontWeight: 500 }}>/ {unit}</span>
          </p>
          <p>{t("appliesFrom", { date: fmt.date(group.current.effectiveFrom) })}</p>
          {group.current.description && <p>{group.current.description}</p>}
        </>
      ) : (
        <p>{t("noCurrent")}</p>
      )}

      {group.upcoming.map((r) => (
        <p key={r.id} style={{ marginTop: 10 }}>
          <span className="panel-role-tag panel-role-tag-warn">{t("upcoming")}</span>{" "}
          {t.rich("upcomingFrom", {
            date: fmt.date(r.effectiveFrom),
            amount: fmt.money(r.amount),
            unit,
            b: (chunks) => <b>{chunks}</b>,
          })}
        </p>
      ))}

      {group.history.length > 0 && (
        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#6d7973" }}>
            {t("history", { count: group.history.length })}
          </summary>
          <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0, fontSize: 12, color: "#5a655d" }}>
            {timeline.slice(timeline.length - group.history.length).map((r) => {
              const idx = timeline.indexOf(r);
              const newer = idx > 0 ? timeline[idx - 1] : null;
              return (
                <li key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "4px 0" }}>
                  <span>
                    {fmt.date(r.effectiveFrom)} — {newer ? fmt.date(newer.effectiveFrom) : "…"}
                  </span>
                  <span>
                    {fmt.money(r.amount)} / {unit}
                    {createdBy[r.id] ? ` · ${createdBy[r.id]}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </div>
  );
}

export function TariflarView() {
  const t = useTranslations("panel.finance.tariffs");
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const canManage = useCanDoEverything();
  const [rates, setRates] = useState<RateResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const createdBy = useCreatedByMap(!!authToken ? authToken : "", "Rate");

  const load = useCallback(() => {
    if (!authToken) return;
    getCurrentRates(authToken)
      .then((res) => {
        setRates(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  if (!authToken) return null;

  const groups = groupRates(rates);

  return (
    <div className="panel-page">
      <div className="panel-toolbar">
        <div style={{ flex: 1 }}>
          <h1>{t("title")}</h1>
          <p className="panel-page-lead">
            {t("lead")}
          </p>
        </div>
        {canManage && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
            {t("newRate")}
          </button>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      {showCreate && (
        <Modal title={t("modalTitle")} onClose={() => setShowCreate(false)}>
          <CreateRateForm
            accessToken={authToken}
            onCancel={() => setShowCreate(false)}
            onSaved={() => {
              setShowCreate(false);
              load();
            }}
          />
        </Modal>
      )}

      <h4 style={{ margin: "0 0 12px" }}>{t("currentTitle")}</h4>
      {groups.length === 0 ? (
        <p className="panel-page-lead">{t("empty")}</p>
      ) : (
        <div className="panel-card-grid">
          {groups.map((g) => (
            <RateCard key={g.key} group={g} createdBy={createdBy} />
          ))}
        </div>
      )}
    </div>
  );
}

function CreateRateForm({
  accessToken,
  onSaved,
  onCancel,
}: {
  accessToken: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("panel.finance.tariffs");
  const errorMessage = useErrorMessages();
  const [rateType, setRateType] = useState<RateTypeKey>("PerSquareMeter");
  const [garageType, setGarageType] = useState<GarageTypeKey | "">("");
  const [amount, setAmount] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError(t("errors.amountPositive"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createRate(accessToken, {
        rateType,
        amount: numericAmount,
        effectiveFrom,
        description: description || null,
        garageType: rateType === "FixedGarage" && garageType ? garageType : null,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <p className="form-error">{error}</p>}
      <div className="form-row">
        <div className="form-field">
          <label htmlFor="rate-type">{t("form.type")}</label>
          <select
            id="rate-type"
            value={rateType}
            onChange={(e) => {
              setRateType(e.target.value as RateTypeKey);
              setGarageType("");
            }}
          >
            {CREATABLE_RATE_TYPES.map((key) => (
              <option key={key} value={key}>
                {t(`rateTypes.${key}`)}
              </option>
            ))}
          </select>
        </div>
        {rateType === "FixedGarage" && (
          <div className="form-field">
            <label htmlFor="rate-garage-type">{t("form.garageType")}</label>
            <select id="rate-garage-type" value={garageType} onChange={(e) => setGarageType(e.target.value as GarageTypeKey | "")}>
              <option value="">{t("allGarageTypes")}</option>
              {GARAGE_TYPES.map((key) => (
                <option key={key} value={key}>
                  {t(`garageTypes.${key}`)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="form-row">
        <div className="form-field">
          <label htmlFor="rate-amount">{t("form.amount")}</label>
          <input
            id="rate-amount"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="rate-effective-from">{t("form.effectiveFrom")}</label>
          <DateInput
            id="rate-effective-from"
            required
            value={effectiveFrom}
            onChange={(e) => setEffectiveFrom(e.target.value)}
          />
        </div>
      </div>
      <div className="form-field">
        <label htmlFor="rate-description">{t("form.description")}</label>
        <input id="rate-description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <FormActions onCancel={onCancel} saving={saving} submitLabel={t("form.submit")} />
    </form>
  );
}
