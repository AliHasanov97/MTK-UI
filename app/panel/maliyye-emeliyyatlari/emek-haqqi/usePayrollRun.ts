"use client";

import { useEffect, useState } from "react";
import {
  calculatePayrollRun,
  getPayrollRunByPeriod,
  approvePayrollRun,
  recalculatePayrollRun,
  payPayslip,
  payAllPayslips,
  exportPayrollRunPdf,
  exportPayslipPdf,
  type PaymentMethodKey,
  type PayrollRunResponse,
} from "../../../lib/api/payments";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { download, parseApiError, previousCalendarMonth } from "./payrollHelpers";

/**
 * Əmək haqqı səhifəsinin bütün data vəziyyəti və əməliyyatları. Səhifə komponenti
 * yalnız bu hook-un qaytardığı dəyərləri komponentlərə ötürür.
 */
export function usePayrollRun() {
  const authToken = useAccessToken();
  const confirm = useConfirm();
  const now = new Date();

  const allowedPeriod = previousCalendarMonth(now);

  const [selectedYear, setSelectedYear] = useState(allowedPeriod.year);
  const [selectedMonth, setSelectedMonth] = useState(allowedPeriod.month);

  const [payrollRun, setPayrollRun] = useState<PayrollRunResponse | null>(null);
  // Dövr dəyişəndə yükləmə vəziyyətini handler-lər qaldırır — effect yalnız sorğunu işə salır.
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [payingAll, setPayingAll] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [payingSlipId, setPayingSlipId] = useState<string | null>(null);
  const [exportingRunId, setExportingRunId] = useState<string | null>(null);
  const [exportingSlipId, setExportingSlipId] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("BankTransfer");

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authToken) return;
    // Dövr sürətlə dəyişdirilsə, köhnə sorğunun cavabı yeni dövrün məlumatını əzmasin.
    let cancelled = false;
    getPayrollRunByPeriod(authToken, selectedYear, selectedMonth)
      .then((run) => {
        if (cancelled) return;
        setPayrollRun(run);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        const apiErr = parseApiError(err);
        if (apiErr.code === "PayrollRun.NotFound") {
          setPayrollRun(null);
        } else {
          setError(apiErr.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, selectedYear, selectedMonth]);

  async function handleCalculate() {
    if (!authToken) return;
    setCalculating(true);
    setError(null);
    try {
      const run = await calculatePayrollRun(authToken, { year: selectedYear, month: selectedMonth });
      setPayrollRun(run);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setCalculating(false);
    }
  }

  async function handleApprove() {
    if (!payrollRun || !authToken) return;
    if (!(await confirm("Əmək haqqı hesablamasını təsdiqləyirsiniz?"))) return;
    setApproving(true);
    setError(null);
    try {
      const updated = await approvePayrollRun(authToken, payrollRun.id);
      setPayrollRun(updated);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setApproving(false);
    }
  }

  async function handlePayAll() {
    if (!payrollRun || !authToken) return;
    if (!(await confirm("Bütün əmək haqqlarını ödənilmiş qeyd edirsiniz?"))) return;
    setPayingAll(true);
    setError(null);
    try {
      const updated = await payAllPayslips(authToken, payrollRun.id, paymentMethod);
      setPayrollRun(updated);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setPayingAll(false);
    }
  }

  async function handleRecalculate() {
    if (!payrollRun || !authToken) return;
    if (!(await confirm("Hesablama yenidən qurulacaq və sonradan əlavə olunan bonus/düzəlişlər nəzərə alınacaq. Davam edilsin?"))) return;
    setRecalculating(true);
    setError(null);
    try {
      const updated = await recalculatePayrollRun(authToken, payrollRun.id);
      setPayrollRun(updated);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setRecalculating(false);
    }
  }

  async function handlePaySlip(employeeId: string) {
    if (!payrollRun || !authToken) return;
    if (!(await confirm("Bu işçinin əmək haqqını ödənilmiş qeyd edirsiniz?"))) return;
    setPayingSlipId(employeeId);
    setError(null);
    try {
      const updated = await payPayslip(authToken, payrollRun.id, employeeId, paymentMethod);
      setPayrollRun(updated);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setPayingSlipId(null);
    }
  }

  async function handleExportRun() {
    if (!payrollRun || !authToken) return;
    setExportingRunId(payrollRun.id);
    setError(null);
    try {
      await download(exportPayrollRunPdf(authToken, payrollRun.id));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setExportingRunId(null);
    }
  }

  async function handleExportSlip(employeeId: string) {
    if (!payrollRun || !authToken) return;
    setExportingSlipId(employeeId);
    setError(null);
    try {
      await download(exportPayslipPdf(authToken, payrollRun.id, employeeId));
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setExportingSlipId(null);
    }
  }

  // Status değərləri: Draft=1, Calculated=2, Approved=3, Paid=4
  const isCalculated = payrollRun && payrollRun.status >= 2;
  const isApproved = payrollRun && payrollRun.status >= 3;
  const isPaid = payrollRun && payrollRun.status === 4;

  // Yalnız bitmiş (keçmiş təqvim) ay üçün YENİ hesablama yaradıla bilər; köhnə aylara baxmaq
  // (tarixçə) sərbəstdir, yeni hesablama isə backend-də də bağlıdır.
  const isAllowedPeriod = selectedYear === allowedPeriod.year && selectedMonth === allowedPeriod.month;
  const hasPayments = payrollRun?.payslips.some((slip) => slip.paidAt !== null) ?? false;

  function shiftMonth(delta: number) {
    const shifted = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setLoading(true);
    setSelectedYear(shifted.getFullYear());
    setSelectedMonth(shifted.getMonth() + 1);
  }

  function selectPeriod(year: number, month: number) {
    setLoading(true);
    setSelectedYear(year);
    setSelectedMonth(month);
  }

  return {
    authToken,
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
  };
}
