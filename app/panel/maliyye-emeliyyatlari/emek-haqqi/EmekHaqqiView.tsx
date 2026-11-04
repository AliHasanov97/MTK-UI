"use client";

import { usePayrollRun } from "./usePayrollRun";
import { EmekPeriodPicker } from "./EmekPeriodPicker";
import { PayrollStats } from "./PayrollStats";
import { PayslipsTable } from "./PayslipsTable";
import { PageHeader } from "../../shared/ui/PageHeader";
import { MONTHS } from "./payrollHelpers";

/** Əmək haqqı səhifəsi — yalnız vəziyyət və kompozisiya. */
export function EmekHaqqiView() {
  const payroll = usePayrollRun();

  if (!payroll.authToken) return null;

  const {
    allowedPeriod,
    selectedYear,
    selectedMonth,
    payrollRun,
    loading,
    calculating,
    approving,
    payingAll,
    recalculating,
    payingSlipId,
    exportingRunId,
    exportingSlipId,
    paymentMethod,
    setPaymentMethod,
    error,
    isCalculated,
    isApproved,
    isPaid,
    isAllowedPeriod,
    hasPayments,
    shiftMonth,
    selectPeriod,
    handleCalculate,
    handleApprove,
    handlePayAll,
    handleRecalculate,
    handlePaySlip,
    handleExportRun,
    handleExportSlip,
  } = payroll;

  return (
    <div className="panel-page">
      <PageHeader
        title="Əmək haqqı"
        actions={
          <EmekPeriodPicker
            allowedPeriod={allowedPeriod}
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            loading={loading}
            calculating={calculating}
            isCalculated={isCalculated}
            isAllowedPeriod={isAllowedPeriod}
            onShiftMonth={shiftMonth}
            onSelectPeriod={selectPeriod}
            onCalculate={handleCalculate}
          />
        }
      >
        Aylıq əmək haqqını bütün işçilər üçün hesablayın. Bonus və düzəlişlər HR-dan avtomatik əlavə
        olunur.
      </PageHeader>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {loading && (
        <div aria-hidden="true">
          <div className="emek-skeleton" />
          <div className="emek-skeleton" />
        </div>
      )}

      {!loading && !payrollRun && (
        <div className="emek-empty">
          <strong>
            {MONTHS[selectedMonth - 1]} {selectedYear} üçün əmək haqqı hesablanmayıb
          </strong>
          <span>
            {isAllowedPeriod
              ? "«Hesabla» düyməsinə basın — əmək haqqı bütün işçilər üçün avtomatik hesablanacaq."
              : `Bu dövr üçün yeni hesablama yaradıla bilməz. Hesablamaq üçün ${MONTHS[allowedPeriod.month - 1]} ${allowedPeriod.year} dövrünü seçin.`}
          </span>
        </div>
      )}

      {!loading && payrollRun && (
        <>
          <PayrollStats run={payrollRun} />
          <PayslipsTable
            run={payrollRun}
            isApproved={isApproved}
            isPaid={isPaid}
            hasPayments={hasPayments}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            approving={approving}
            onApprove={handleApprove}
            payingAll={payingAll}
            onPayAll={handlePayAll}
            recalculating={recalculating}
            onRecalculate={handleRecalculate}
            exportingRunId={exportingRunId}
            onExportRun={handleExportRun}
            payingSlipId={payingSlipId}
            onPaySlip={handlePaySlip}
            exportingSlipId={exportingSlipId}
            onExportSlip={handleExportSlip}
          />
        </>
      )}
    </div>
  );
}
