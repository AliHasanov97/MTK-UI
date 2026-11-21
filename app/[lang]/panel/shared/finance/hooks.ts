"use client";

import { useCallback, useEffect, useState } from "react";
import { QueryComparisonType } from "../../../lib/api/buildings";
import {
  getChargesByOwner,
  getPaymentsByProperty,
  getPropertyBalance,
  searchAuditLogs,
  type ChargeResponse,
  type PaymentResponse,
} from "../../../lib/api/payments";
import { useErrorMessages } from "../errors";

/**
 * Fetches a single apartment/garage's charges, its targeted payments, and its
 * authoritative balance (via getPropertyBalance, which — unlike summing this
 * property's own charges — also counts a targeted payment's unapplied advance:
 * pay 120 for a unit that owes 30 and the other 90 still belongs to this unit
 * as a credit, not to whichever other property happens to be iterated first).
 * ChargesTable/PaymentsTable fetch each row's own allocation breakdown lazily,
 * only when that row is expanded.
 */
export function usePropertyFinance(accessToken: string | undefined, ownerId: string | undefined, propertyId: string) {
  const errorMessage = useErrorMessages();
  const [charges, setCharges] = useState<ChargeResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    if (!accessToken || !ownerId) {
      Promise.resolve().then(() => {
        setCharges([]);
        setPayments([]);
        setBalance(0);
      });
      return;
    }
    Promise.all([
      getChargesByOwner(accessToken, ownerId),
      getPaymentsByProperty(accessToken, propertyId),
      getPropertyBalance(accessToken, propertyId),
    ])
      .then(([allCharges, targetedPayments, propertyBalance]) => {
        setCharges(allCharges.filter((c) => c.apartmentId === propertyId || c.garageId === propertyId));
        setPayments(targetedPayments);
        setBalance(propertyBalance.currentBalance);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, ownerId, propertyId, errorMessage]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { charges, payments, balance, error, reload };
}

/**
 * Mülkiyyət əməliyyatları üçün borc qapısı (transfer / sahibin çıxarılması):
 * `active` true olan kimi əmlakın balansı birbaşa API-dan çəkilir və qalıq borc
 * hesablanır. `blocked` yoxlama davam edəndə, yoxlama alınmadıqda və ya borc
 * qalandıqda true-dur — əməliyyat yalnız false olanda icazələnir. Göndərmə
 * anında `checkDebt()`-i təkrar çağırmaq modal açıldıqdan sonra yaranmış yeni
 * borcu da tutur (null = yoxlama alınmadı).
 */
export function usePropertyDebtGate(accessToken: string | undefined, propertyId: string, active: boolean) {
  const errorMessage = useErrorMessages();
  const [checking, setChecking] = useState(false);
  const [debt, setDebt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkDebt = useCallback(async (): Promise<number | null> => {
    if (!accessToken) return null;
    setChecking(true);
    setError(null);
    try {
      const balance = await getPropertyBalance(accessToken, propertyId);
      const outstanding = Math.max(0, -balance.currentBalance);
      setDebt(outstanding);
      return outstanding;
    } catch (err) {
      setError(errorMessage(err));
      setDebt(null);
      return null;
    } finally {
      setChecking(false);
    }
  }, [accessToken, propertyId, errorMessage]);

  useEffect(() => {
    // setState birbaşa effect gövdəsindən deyil, microtask-dan çağırılır
    // (React-in "set-state-in-effect" qaydası).
    let cancelled = false;
    const run = async () => {
      if (active) {
        await checkDebt();
      } else if (!cancelled) {
        setDebt(null);
        setError(null);
      }
    };
    void Promise.resolve().then(run);
    return () => {
      cancelled = true;
    };
  }, [active, checkDebt]);

  const blocked = checking || error !== null || (debt ?? 0) > 0.005;

  return { checking, debt, error, blocked, checkDebt };
}

/**
 * "Kim yaradıb?" — hər entity dəyişikliyi avtomatik AuditLogs-a yazılır (EF
 * SaveChanges interceptor), bu sadəcə həmin entity üçün "Created" qeydini
 * tapıb yaradan istifadəçinin adını qaytarır. Entity heç vaxt silinmədiyi
 * üçün "Created" = yeganə/ilk qeyd, əlavə sort-a ehtiyac yoxdur.
 */
export type AuditableEntityType =
  | "Charge"
  | "Payment"
  | "Vendor"
  | "Customer"
  | "Contract"
  | "Rate"
  | "Transaction"
  | "OwnerBalance"
  | "PaymentAllocation"
  | "ContractService";

export function useCreatedBy(accessToken: string, entityType: AuditableEntityType, entityId: string) {
  const [createdBy, setCreatedBy] = useState<string | null>(null);

  useEffect(() => {
    if (!entityId) return;
    searchAuditLogs(accessToken, {
      filters: [
        { columnName: "EntityType", comparison: QueryComparisonType.Equals, value: entityType },
        { columnName: "EntityId", comparison: QueryComparisonType.Equals, value: entityId },
        { columnName: "Action", comparison: QueryComparisonType.Equals, value: "Created" },
      ],
      pageSize: 1,
    })
      .then((res) => setCreatedBy(res.auditLogs[0]?.user?.name ?? null))
      .catch(() => setCreatedBy(null));
  }, [accessToken, entityType, entityId]);

  return createdBy;
}

/**
 * `useCreatedBy`-ın toplu versiyası — bir siyahıdaki ONLARLA sətir üçün hərəsinə
 * ayrıca sorğu göndərmək əvəzinə, bu entity tipinin BÜTÜN "Created" qeydlərini
 * bir dəfəyə çəkib entityId -> ad lüğəti qaytarır (TariflarView, Tranzaksiyalar,
 * Müqavilə xidmətləri, ödəniş bölgüsü sətirləri kimi siyahı görünüşləri üçün).
 */
export function useCreatedByMap(accessToken: string, entityType: AuditableEntityType, pageSize = 200) {
  const [map, setMap] = useState<Record<string, string>>({});

  useEffect(() => {
    searchAuditLogs(accessToken, {
      filters: [
        { columnName: "EntityType", comparison: QueryComparisonType.Equals, value: entityType },
        { columnName: "Action", comparison: QueryComparisonType.Equals, value: "Created" },
      ],
      pageSize,
    })
      .then((res) => {
        const next: Record<string, string> = {};
        res.auditLogs.forEach((l) => {
          if (l.user) next[l.entityId] = l.user.name;
        });
        setMap(next);
      })
      .catch(() => setMap({}));
  }, [accessToken, entityType, pageSize]);

  return map;
}
