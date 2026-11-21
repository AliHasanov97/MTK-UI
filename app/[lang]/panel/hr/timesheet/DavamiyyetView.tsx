"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { downloadTimesheet, getTimesheet, type Timesheet } from "../../../lib/api/hr";
import { EntityLink, entityHref } from "../../EntityLinks";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";

const pad = (n: number) => String(n).padStart(2, "0");

type LegendItem = { code: string; cls: string };
const LEGEND_GROUPS: { titleKey: string; items: LegendItem[] }[] = [
  {
    titleKey: "legend.workRest",
    items: [
      { code: "İ", cls: "tb-work" },
      { code: "Q", cls: "tb-off" },
      { code: "B", cls: "tb-holiday" },
    ],
  },
  {
    titleKey: "legend.leaves",
    items: [
      { code: "M", cls: "tb-m" },
      { code: "TM", cls: "tb-tm" },
      { code: "ÖM", cls: "tb-om" },
      { code: "Y", cls: "tb-y" },
    ],
  },
  {
    titleKey: "legend.other",
    items: [
      { code: "X", cls: "tb-sick" },
      { code: "E", cls: "tb-trip" },
      { code: "İG", cls: "tb-absent" },
    ],
  },
];

function codeClass(code: string): string {
  switch (code) {
    case "İ":
      return "tb-work";
    case "Q":
      return "tb-off";
    case "B":
    case "H":
      return "tb-holiday";
    case "M":
      return "tb-m";
    case "TM":
      return "tb-tm";
    case "ÖM":
      return "tb-om";
    case "Y":
      return "tb-y";
    case "X":
      return "tb-sick";
    case "E":
      return "tb-trip";
    case "İG":
      return "tb-absent";
    case "-":
      return "tb-none";
    default:
      return "tb-m";
  }
}

function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(year, month - 1 + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

export function DavamiyyetView() {
  const authToken = useAccessToken();
  const t = useTranslations("panel.hr.timesheet");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const now = new Date();
  const months = t.raw("months") as string[];
  const weekdays = t.raw("weekdays") as string[];
  const [period, setPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [sheet, setSheet] = useState<Timesheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!authToken) return;
    getTimesheet(authToken, period.year, period.month)
      .then((res) => {
        setSheet(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, period, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;

  function go(delta: number) {
    setSheet(null);
    setPeriod((p) => shiftMonth(p.year, p.month, delta));
  }

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await downloadTimesheet(accessToken, period.year, period.month);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  const days = sheet
    ? Array.from({ length: sheet.daysInMonth }, (_, i) => {
        const day = i + 1;
        const weekday = new Date(period.year, period.month - 1, day).getDay();
        return { day, weekday, weekend: weekday === 0 || weekday === 6 };
      })
    : [];
  const weekendCount = days.filter((d) => d.weekend).length;
  const today = new Date();
  const todayDay =
    today.getFullYear() === period.year && today.getMonth() + 1 === period.month ? today.getDate() : null;

  return (
    <div>
      <div className="tb-toolbar">
        <div className="tb-period">
          <button type="button" className="panel-btn panel-btn-sm" aria-label={t("prevMonth")} onClick={() => go(-1)}>
            ‹
          </button>
          <select
            className="panel-select"
            aria-label={t("month")}
            value={period.month}
            onChange={(e) => {
              setSheet(null);
              setPeriod({ ...period, month: Number(e.target.value) });
            }}
          >
            {months.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
          <input
            className="panel-select tb-year"
            type="number"
            aria-label={t("year")}
            min={2000}
            max={2100}
            value={period.year}
            onChange={(e) => {
              const y = Number(e.target.value);
              if (y >= 2000 && y <= 2100) {
                setSheet(null);
                setPeriod({ ...period, year: y });
              }
            }}
          />
          <button type="button" className="panel-btn panel-btn-sm" aria-label={t("nextMonth")} onClick={() => go(1)}>
            ›
          </button>
          <button
            type="button"
            className="panel-btn panel-btn-sm"
            onClick={() => {
              setSheet(null);
              setPeriod({ year: now.getFullYear(), month: now.getMonth() + 1 });
            }}
          >
            {t("thisMonth")}
          </button>
        </div>
        <button
          type="button"
          className="panel-btn panel-btn-primary"
          disabled={exporting || !sheet}
          onClick={handleExport}
        >
          {exporting ? t("exporting") : t("exportExcel")}
        </button>
      </div>

      {sheet && (
        <div className="tb-summary">
          <div className="tb-summary-item">
            <strong>{sheet.employees.length}</strong>
            <span>{t("employees")}</span>
          </div>
          <div className="tb-summary-item">
            <strong>{sheet.daysInMonth}</strong>
            <span>{t("calendarDays")}</span>
          </div>
          <div className="tb-summary-item">
            <strong>{weekendCount}</strong>
            <span>{t("weekendDays")}</span>
          </div>
          <div className="tb-summary-item">
            <strong>{sheet.employees[0]?.normWorkingDays ?? tc("emptyValue")}</strong>
            <span>{t("normWorkingDays")}</span>
          </div>
        </div>
      )}

      <div className="tb-legend">
        {LEGEND_GROUPS.map((g) => (
          <div key={g.titleKey} className="tb-legend-group">
            <span className="tb-legend-title">{t(g.titleKey)}</span>
            <div className="tb-legend-list">
              {g.items.map((l) => (
                <span key={l.code} className="tb-legend-item">
                  <span className={`tb-chip ${l.cls}`}>{l.code}</span>
                  {t.has(`codes.${l.code}`) ? t(`codes.${l.code}`) : l.code}
                </span>
              ))}
            </div>
          </div>
        ))}
        <div className="tb-legend-group">
          <span className="tb-legend-title">{t("legend.weekendTitle")}</span>
          <div className="tb-legend-list">
            <span className="tb-legend-item">
              <span className="tb-legend-weekend">{t("legend.weekendChip")}</span>
              {t("legend.weekendHint")}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!sheet ? (
        !error && <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="tb-wrap">
          <table className="tb-table">
            <thead>
              <tr>
                <th className="tb-sticky tb-col-no" rowSpan={2}>
                  №
                </th>
                <th className="tb-sticky tb-col-name" rowSpan={2}>
                  {t("employee")}
                </th>
                {days.map((d) => (
                  <th
                    key={d.day}
                    className={`tb-day-head ${d.weekend ? "tb-weekend" : ""} ${d.day === todayDay ? "tb-today" : ""}`}
                  >
                    {d.day}
                  </th>
                ))}
                <th rowSpan={2} className="tb-sum-head">
                  {t("normHeader")}
                  <small>{t("daysHours")}</small>
                </th>
                <th rowSpan={2} className="tb-sum-head">
                  {t("actualHeader")}
                  <small>{t("daysHours")}</small>
                </th>
                <th rowSpan={2} className="tb-sum-head">
                  {t("vacationHeader")}
                  <small>{t("days")}</small>
                </th>
              </tr>
              <tr>
                {days.map((d) => (
                  <th
                    key={d.day}
                    className={`tb-wd-head ${d.weekend ? "tb-weekend" : ""} ${d.day === todayDay ? "tb-today" : ""}`}
                  >
                    {weekdays[d.weekday]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.employees.length === 0 && (
                <tr>
                  <td colSpan={days.length + 5} className="tb-empty">
                    {t("noEmployees")}
                  </td>
                </tr>
              )}
              {sheet.employees.map((row) => {
                const byDay = new Map(row.days.map((d) => [d.day, d]));
                return (
                  <tr key={row.employee.id}>
                    <td className="tb-sticky tb-col-no">{row.registerNumber}</td>
                    <td className="tb-sticky tb-col-name">
                      <strong>
                        <EntityLink href={entityHref.employee(row.employee.id)}>{row.employee.name}</EntityLink>
                      </strong>
                      {row.position && <small>{row.position.name}</small>}
                    </td>
                    {days.map((d) => {
                      const cell = byDay.get(d.day);
                      const code = cell?.dayCode ?? "-";
                      const cellDate = fmt.date(`${period.year}-${pad(period.month)}-${pad(d.day)}`);
                      return (
                        <td
                          key={d.day}
                          className={`tb-cell ${d.weekend ? "tb-weekend" : ""} ${d.day === todayDay ? "tb-today" : ""}`}
                          title={
                            cell?.workedHours
                              ? t("cellTitle", { date: cellDate, hours: cell.workedHours })
                              : cellDate
                          }
                        >
                          <span className={`tb-chip ${codeClass(code)}`}>{code}</span>
                          {code === "İ" && cell?.workedHours ? <small>{cell.workedHours}</small> : null}
                        </td>
                      );
                    })}
                    <td className="tb-sum">
                      {row.normWorkingDays} / {row.normWorkedHours}
                    </td>
                    <td className="tb-sum">
                      <strong>
                        {row.actualWorkingDays} / {row.actualWorkedHours}
                      </strong>
                    </td>
                    <td className="tb-sum">
                      {row.annualLeaveDays + row.educationLeaveDays + row.unpaidLeaveDays + row.socialLeaveDays}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
