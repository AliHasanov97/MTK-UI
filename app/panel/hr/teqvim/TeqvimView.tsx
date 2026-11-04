"use client";

import { useEffect, useState } from "react";
import {
  deleteCalendarDay,
  getCalendarYear,
  type CalendarDay,
  type CalendarYear,
} from "../../../lib/api/hr";
import { formatDate, hrErrorMessage } from "../shared";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { BulkModal } from "./BulkModal";
import { CalendarDayModal } from "./CalendarDayModal";
import { MonthCard } from "./MonthCard";
import { SCHEDULES, type EditTarget } from "./teqvimHelpers";

/** İş təqvimi — yalnız il/qrafik seçimi, data və kompozisiya. */
export function TeqvimView() {
  const authToken = useAccessToken();
  const confirm = useConfirm();
  const [year, setYear] = useState(new Date().getFullYear());
  const [schedule, setSchedule] = useState(1);
  const [sheets, setSheets] = useState<Record<number, CalendarYear> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<EditTarget | null>(null);
  const [bulk, setBulk] = useState(false);

  useEffect(() => {
    if (!authToken) return;
    Promise.all([getCalendarYear(authToken, year, 1), getCalendarYear(authToken, year, 2)])
      .then(([five, six]) => {
        setSheets({ 1: five, 2: six });
        setError(null);
      })
      .catch((err) => setError(hrErrorMessage(err)));
  }, [authToken, year, reloadKey]);

  if (!authToken) return null;
  const accessToken = authToken;
  const data = sheets?.[schedule] ?? null;

  function changeYear(delta: number) {
    setSheets(null);
    setYear((y) => y + delta);
  }

  async function handleDelete(day: CalendarDay) {
    if (!(await confirm(`${formatDate(day.date)} — "${day.name}" silinsin?`))) return;
    try {
      await deleteCalendarDay(accessToken, day.id);
      setEditing(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(hrErrorMessage(err));
    }
  }

  const entryCount = data ? data.months.reduce((n, m) => n + m.days.length, 0) : 0;

  return (
    <div>
      <div className="cal-toolbar">
        <div className="cal-year">
          <button type="button" aria-label="Əvvəlki il" onClick={() => changeYear(-1)}>
            ‹
          </button>
          <strong>{year}</strong>
          <button type="button" aria-label="Növbəti il" onClick={() => changeYear(1)}>
            ›
          </button>
        </div>
        <div className="ledger-segmented" role="tablist" aria-label="İş həftəsi">
          {SCHEDULES.map((o) => (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={schedule === o.value}
              className={schedule === o.value ? "active" : ""}
              onClick={() => setSchedule(o.value)}
            >
              {o.label} iş həftəsi
            </button>
          ))}
        </div>
        <div className="cal-actions">
          <button type="button" className="panel-btn" onClick={() => setBulk(true)}>
            Toplu əlavə et
          </button>
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setEditing({ day: null })}>
            + Gün əlavə et
          </button>
        </div>
      </div>

      {notice && (
        <div className="cal-notice" role="status">
          <span>{notice}</span>
          <button type="button" aria-label="Bağla" onClick={() => setNotice(null)}>
            ✕
          </button>
        </div>
      )}
      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!data || !sheets ? (
        !error && <p className="panel-page-lead">Yüklənir…</p>
      ) : (
        <>
          <div className="tb-summary">
            <div className="tb-summary-item">
              <strong>{data.yearTotal.workingDays}</strong>
              <span>İş günü</span>
            </div>
            <div className="tb-summary-item">
              <strong>{data.yearTotal.nonWorkingDays}</strong>
              <span>Qeyri-iş günü</span>
            </div>
            <div className="tb-summary-item">
              <strong>{entryCount}</strong>
              <span>Qeyd olunmuş gün</span>
            </div>
            <div className="tb-summary-item">
              <strong>
                {sheets[1].yearTotal.workingDays} / {sheets[2].yearTotal.workingDays}
              </strong>
              <span>İş günü: 5 / 6 günlük</span>
            </div>
          </div>

          <div className="cal-legend">
            <span><i className="cal-dot" style={{ background: "#fde3e3" }} /> Bayram</span>
            <span><i className="cal-dot" style={{ background: "#e1f2d3" }} /> Əvəz iş günü</span>
            <span><i className="cal-dot" style={{ background: "#e6e9e4" }} /> Qeyri-iş günü (qeyd)</span>
            <span><i className="cal-dot" style={{ background: "#fdf1e7" }} /> Həftə sonu</span>
            <span>Gün üzərinə klikləyərək əlavə edin və ya redaktə edin</span>
          </div>

          <div className="cal-grid">
            {data.months.map((m) => (
              <MonthCard
                key={m.month}
                year={data.year}
                month={m}
                schedule={schedule}
                onPick={(date, day) => setEditing({ day, date })}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </>
      )}

      {editing && (
        <CalendarDayModal
          accessToken={accessToken}
          target={editing}
          year={year}
          defaultSchedule=""
          onClose={() => setEditing(null)}
          onDelete={handleDelete}
          onSaved={() => {
            setEditing(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
      {bulk && (
        <BulkModal
          accessToken={accessToken}
          year={year}
          onClose={() => setBulk(false)}
          onSaved={(msg) => {
            setBulk(false);
            setNotice(msg);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
