"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  getEmployee,
  type EmployeeDetail,
} from "../../../../lib/api/hr";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";
import { fullName } from "../../shared";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";
import type { EmployeeSectionKey } from "../EmployeeSections";
import { EmployeeDocumentsTab } from "./EmployeeDocumentsTab";
import { PaymentsTab } from "./EmployeePaymentsTab";
import { EducationTab } from "./EmployeeEducationTab";
import { EditSectionModal } from "./EmployeeEditModal";
import { InfoTab } from "./EmployeeInfoTab";
import { ScheduleTab } from "./EmployeeScheduleTab";
import { VacationBalanceTab } from "./EmployeeVacationTab";
import { WorkHistoryTab } from "./EmployeeWorkHistoryTab";
import { useEmployeeDetailFormat } from "./employeeDetailFormat";

type Tab = "info" | "schedule" | "work" | "education" | "vacation" | "documents" | "payments";

const TABS: Tab[] = ["info", "schedule", "work", "education", "vacation", "documents", "payments"];

/** İşçi detal səhifəsi — yalnız başlıq, tab seçimi və kompozisiya. */
export function EmployeeDetailView({ employeeId }: { employeeId: string }) {
  const t = useTranslations("panel.hr.employees.detail");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const authToken = useAccessToken();
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const { experienceText } = useEmployeeDetailFormat();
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
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, employeeId, reloadKey, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{t("errorTitle")}</h2>
        <p>{error}</p>
      </div>
    );
  }
  if (!employee) return <p className="panel-page-lead">{tc("loading")}</p>;

  const initials = `${employee.surname[0] ?? ""}${employee.name[0] ?? ""}`.toUpperCase();

  const enumText = (group: string, value: number | null | undefined) => {
    if (value === null || value === undefined) return "—";
    return te.has(`${group}.${value}`) ? te(`${group}.${value}`) : String(value);
  };

  return (
    <div>
      <div className="hr-profile">
        <div className="hr-avatar">{initials}</div>
        <div className="hr-profile-main">
          <h2>{fullName(employee)}</h2>
          <p>
            {employee.job?.name ?? t("jobNotAssigned")} · {t("registerNumber", { number: employee.registerNumber })}
          </p>
        </div>
        <div className="hr-profile-stats">
          <div className="hr-stat">
            <strong>{fmt.date(employee.startWorkDate)}</strong>
            <span>{t("startedAt")}</span>
          </div>
          <div className="hr-stat">
            <strong>{experienceText(employee.organizationWorkExperience)}</strong>
            <span>{t("inThisOrganization")}</span>
          </div>
          <div className="hr-stat">
            <strong>{enumText("employmentTypes", employee.employmentType)}</strong>
            <span>{t("employmentType")}</span>
          </div>
          <div className="hr-stat">
            <span
              className={`panel-role-tag ${employee.isActive === 1 ? "panel-role-tag-good" : "panel-role-tag-bad"}`}
            >
              {enumText("employeeStatuses", employee.isActive)}
            </span>
          </div>
        </div>
      </div>

      <div className="hr-tabs">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            className={`hr-tab ${tab === key ? "hr-tab-active" : ""}`}
            onClick={() => setTab(key)}
          >
            {t(`tabs.${key}`)}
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
