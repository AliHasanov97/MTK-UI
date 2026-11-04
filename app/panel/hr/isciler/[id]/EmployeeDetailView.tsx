"use client";

import { useEffect, useState } from "react";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  getEmployee,
  optionLabel,
  type EmployeeDetail,
} from "../../../../lib/api/hr";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";
import { formatDate, fullName, hrErrorMessage } from "../../shared";
import type { EmployeeSectionKey } from "../EmployeeSections";
import { EmployeeDocumentsTab } from "./EmployeeDocumentsTab";
import { PaymentsTab } from "./EmployeePaymentsTab";
import { EducationTab } from "./EmployeeEducationTab";
import { EditSectionModal } from "./EmployeeEditModal";
import { InfoTab } from "./EmployeeInfoTab";
import { ScheduleTab } from "./EmployeeScheduleTab";
import { VacationBalanceTab } from "./EmployeeVacationTab";
import { WorkHistoryTab } from "./EmployeeWorkHistoryTab";
import { experienceText } from "./employeeDetailFormat";

type Tab = "info" | "schedule" | "work" | "education" | "vacation" | "documents" | "payments";

const TABS: { key: Tab; label: string }[] = [
  { key: "info", label: "Məlumatlar" },
  { key: "schedule", label: "İş qrafiki" },
  { key: "work", label: "İş tarixçəsi" },
  { key: "education", label: "Təhsil" },
  { key: "vacation", label: "Məzuniyyət balansı" },
  { key: "documents", label: "Ərizə və əmrlər" },
  { key: "payments", label: "Maaş ödənişləri" },
];

/** İşçi detal səhifəsi — yalnız başlıq, tab seçimi və kompozisiya. */
export function EmployeeDetailView({ employeeId }: { employeeId: string }) {
  const authToken = useAccessToken();
  const [employee, setEmployee] = useState<EmployeeDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("info");
  const [editing, setEditing] = useState<EmployeeSectionKey | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!authToken) return;
    getEmployee(authToken, employeeId)
      .then((e) => {
        setEmployee(e);
        setError(null);
      })
      .catch((err) => setError(hrErrorMessage(err)));
  }, [authToken, employeeId, reloadKey]);

  if (!authToken) return null;
  const accessToken = authToken;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>İşçi alınmadı</h2>
        <p>{error}</p>
      </div>
    );
  }
  if (!employee) return <p className="panel-page-lead">Yüklənir…</p>;

  const initials = `${employee.surname[0] ?? ""}${employee.name[0] ?? ""}`.toUpperCase();

  return (
    <div>
      <div className="hr-profile">
        <div className="hr-avatar">{initials}</div>
        <div className="hr-profile-main">
          <h2>{fullName(employee)}</h2>
          <p>
            {employee.job?.name ?? "Vəzifə təyin edilməyib"} · Tabel №{employee.registerNumber}
          </p>
        </div>
        <div className="hr-profile-stats">
          <div className="hr-stat">
            <strong>{formatDate(employee.startWorkDate)}</strong>
            <span>İşə başlama</span>
          </div>
          <div className="hr-stat">
            <strong>{experienceText(employee.organizationWorkExperience)}</strong>
            <span>Bu təşkilatda</span>
          </div>
          <div className="hr-stat">
            <strong>{optionLabel(EMPLOYMENT_TYPES, employee.employmentType)}</strong>
            <span>İş rejimi</span>
          </div>
          <div className="hr-stat">
            <span
              className={`panel-role-tag ${employee.isActive === 1 ? "panel-role-tag-good" : "panel-role-tag-bad"}`}
            >
              {optionLabel(EMPLOYEE_STATUSES, employee.isActive)}
            </span>
          </div>
        </div>
      </div>

      <div className="hr-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`hr-tab ${tab === t.key ? "hr-tab-active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "info" && <InfoTab employee={employee} onEdit={setEditing} />}
      {tab === "schedule" && <ScheduleTab accessToken={accessToken} employeeId={employeeId} />}
      {tab === "work" && <WorkHistoryTab accessToken={accessToken} employeeId={employeeId} />}
      {tab === "education" && <EducationTab accessToken={accessToken} employeeId={employeeId} />}
      {tab === "vacation" && <VacationBalanceTab accessToken={accessToken} employeeId={employeeId} />}
      {tab === "documents" && <EmployeeDocumentsTab accessToken={accessToken} employeeId={employeeId} />}
      {tab === "payments" && <PaymentsTab accessToken={accessToken} employeeId={employeeId} employeeFullName={fullName(employee)} />}

      {editing && (
        <EditSectionModal
          section={editing}
          employee={employee}
          accessToken={accessToken}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
