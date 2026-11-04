"use client";

import { useCallback, useEffect, useState } from "react";
import { useCanDoEverything, useIsAdmin } from "../../lib/auth/roles";
import { QueryComparisonType, SortDirection, type QueryFilter } from "../../lib/api/buildings";
import {
  getChargeAllocations,
  searchCharges,
  type ChargeAllocationResponse,
  type ChargeResponse,
} from "../../lib/api/payments";
import { GenerateChargesModal } from "./GenerateChargesModal";
import { useCreatedByMap } from "../shared/finance";
import { errorMessage } from "../shared/errors";
import { useAuth } from "../../lib/auth/AuthContext";
import { AddChargeModal } from "./AddChargeModal";
import { ChargeAllocationModal } from "./ChargeAllocationModal";
import { ChargeGroupCard } from "./ChargeGroupCard";
import { PageHeader } from "../shared/ui/PageHeader";
import { DebtFilterCard, type DebtScope } from "./DebtFilterCard";

const PAGE_SIZE = 20;

export function BorclarView() {
  const auth = useAuth();
  const canManage = useCanDoEverything();
  const isAdmin = useIsAdmin();
  const [charges, setCharges] = useState<ChargeResponse[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<DebtScope>("open");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showAddCharge, setShowAddCharge] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const allocationCreators = useCreatedByMap(auth.status === "authenticated" ? auth.accessToken : "", "PaymentAllocation");

  // Hansı borcun hansı ödənişlərlə (avansdan və ya birbaşa) bağlandığı — tələb
  // üzrə yüklənir, çünki sətir sayı çox ola bilər.
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [allocationsByCharge, setAllocationsByCharge] = useState<Record<string, ChargeAllocationResponse[]>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Axtarış debounce olunur ki, hər düymə basışında sorğu getməsin.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  // Server tərəfli filtr + axtarış + səhifələmə. Status enum-u rəqəm kimi gedir:
  // Unpaid=0, PartiallyPaid=1, Paid=2, Cancelled=3. Ləğv edilmiş borc açıq borc
  // sayılmır. OwnerId üzrə sıralama eyni sahibin haqlarını yan-yana saxlayır.
  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    const filters: QueryFilter[] = [];
    if (scope === "open") {
      filters.push({ columnName: "Status", comparison: QueryComparisonType.NotEquals, value: 2 });
      filters.push({ columnName: "Status", comparison: QueryComparisonType.NotEquals, value: 3 });
    } else if (scope === "paid") {
      filters.push({ columnName: "Status", comparison: QueryComparisonType.Equals, value: 2 });
    }
    searchCharges(auth.accessToken, {
      filters,
      searchTerm: searchTerm || undefined,
      sortCriteria: { columnName: "OwnerId", direction: SortDirection.Ascending },
      page: page - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setCharges(res.charges);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, scope, searchTerm, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (auth.status !== "authenticated") return null;

  // Arrow (not a hoisted function declaration) so TypeScript keeps the
  // "authenticated" narrowing of `auth` inside this closure.
  const toggleAllocations = (chargeId: string) => {
    if (expandedId === chargeId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(chargeId);
    if (!allocationsByCharge[chargeId]) {
      setLoadingId(chargeId);
      getChargeAllocations(auth.accessToken, chargeId)
        .then((res) => setAllocationsByCharge((prev) => ({ ...prev, [chargeId]: res })))
        .catch((err) => setError(errorMessage(err)))
        .finally(() => setLoadingId(null));
    }
  };

  const visible = charges ?? [];

  // Sahibə görə qruplaşdırma (səhifədəki haqlar OwnerId ilə sıralanıb)
  const groupMap = new Map<string, { ownerId: string; name: string; charges: ChargeResponse[] }>();
  for (const c of visible) {
    const group = groupMap.get(c.ownerId);
    if (group) group.charges.push(c);
    else groupMap.set(c.ownerId, { ownerId: c.ownerId, name: c.partyName ?? "Sakin", charges: [c] });
  }
  const pageGroups = Array.from(groupMap.values());
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const selectedCharge = charges?.find((charge) => charge.id === expandedId) ?? null;

  return (
    <div className="panel-page debt-page">
      <PageHeader
        className="debt-page-heading"
        eyebrow="MALİYYƏ İZLƏMƏSİ"
        title="Borclar"
        actions={
          canManage && (
            <div className="debt-head-actions">
              {isAdmin && (
                <button type="button" className="panel-btn" onClick={() => setShowGenerate(true)}>
                  Dövr üçün borcları yarat
                </button>
              )}
              <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowAddCharge(true)}>
                + Yeni haqq əlavə et
              </button>
            </div>
          )
        }
      >
        Sakinlər üzrə açıq haqları, ödənişləri və qalıq borcları izləyin.
      </PageHeader>

      {error && <p className="ledger-alert" role="alert">{error}</p>}

      <DebtFilterCard
        totalCount={totalCount}
        search={search}
        onSearchChange={setSearch}
        scope={scope}
        onScopeChange={(value) => {
          setScope(value);
          setPage(1);
        }}
      />

      {!charges ? (
        <div className="debt-charge-list" aria-label="Borclar yüklənir">
          {Array.from({ length: 4 }).map((_, index) => <div key={index} className="debt-charge-skeleton" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="debt-empty">
          <span aria-hidden="true">₼</span>
          <strong>{scope === "open" ? "Açıq borc yoxdur" : "Uyğun borc tapılmadı"}</strong>
          <p>{scope === "open" ? "Bütün haqlar ödənilib." : "Axtarışı dəyişin və ya başqa filtri seçin."}</p>
        </div>
      ) : (
        <div className="debt-charge-list">
          {pageGroups.map((group) => (
            <ChargeGroupCard
              key={group.ownerId}
              group={group}
              allocationsByCharge={allocationsByCharge}
              loadingId={loadingId}
              onToggleAllocations={toggleAllocations}
              onPaid={load}
            />
          ))}
        </div>
      )}

      {totalCount > PAGE_SIZE && (
        <div className="debt-pagination">
          <span>{totalCount} haqq · Səhifə {page}/{pageCount}</span>
          <div>
            <button type="button" className="panel-btn panel-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Əvvəlki</button>
            <button type="button" className="panel-btn panel-btn-sm" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>Növbəti</button>
          </div>
        </div>
      )}

      {selectedCharge && (
        <ChargeAllocationModal
          charge={selectedCharge}
          accessToken={auth.accessToken}
          allocations={allocationsByCharge[selectedCharge.id] ?? []}
          loading={loadingId === selectedCharge.id}
          allocationCreators={allocationCreators}
          onClose={() => setExpandedId(null)}
        />
      )}

      {showGenerate && (
        <GenerateChargesModal
          accessToken={auth.accessToken}
          onClose={() => setShowGenerate(false)}
          onDone={() => setReloadKey((k) => k + 1)}
        />
      )}

      {showAddCharge && (
        <AddChargeModal
          accessToken={auth.accessToken}
          onClose={() => setShowAddCharge(false)}
          onSaved={() => {
            setShowAddCharge(false);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
