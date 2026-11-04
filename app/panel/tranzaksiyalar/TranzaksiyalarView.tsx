"use client";

import { useCallback, useEffect, useState } from "react";
import { useCanPay } from "../../lib/auth/roles";
import { SortDirection } from "../../lib/api/buildings";
import {
  searchTransactions,
  transactionDirectionFromOrdinal,
  type TransactionDirectionKey,
  type TransactionResponse,
} from "../../lib/api/payments";
import { useCreatedByMap } from "../shared/finance";
import { errorMessage } from "../shared/errors";
import { useAccessToken } from "../shared/hooks/useAccessToken";
import { TransactionFilters } from "./TransactionFilters";
import { TransactionDocumentModal } from "./TransactionDocumentModal";
import { TransactionsTable } from "./TransactionsTable";
import {
  FETCH_SIZE,
  PAGE_SIZE,
  currentMonthRange,
  formatDate,
  groupByMonth,
  rangeEndMs,
  rangeStartMs,
  type KindFilter,
  type Row,
} from "./transactionHelpers";
import { PageHeader } from "../shared/ui/PageHeader";

/** Tranzaksiya jurnalı — yalnız data, filtrləmə və kompozisiya. */
export function TranzaksiyalarView() {
  const authToken = useAccessToken();
  const canUploadDocuments = useCanPay();
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState(() => currentMonthRange().start);
  const [endDate, setEndDate] = useState(() => currentMonthRange().end);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [docTarget, setDocTarget] = useState<Row | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const transactionCreators = useCreatedByMap(!!authToken ? authToken : "", "Transaction");

  const load = useCallback(() => {
    if (!authToken) return;
    searchTransactions(authToken, {
      sortCriteria: { columnName: "TransactionDate", direction: SortDirection.Descending },
      pageSize: FETCH_SIZE,
    })
      .then((res) => {
        setTransactions(res.transactions);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [authToken]);

  useEffect(() => {
    load();
  }, [load]);

  // Any filter change restarts pagination from the first page.
  const filterSignature = JSON.stringify([search, startDate, endDate, kindFilter, categoryFilter]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  if (!authToken) return null;

  const allRows: Row[] = transactions
    .map((t): Row => {
      const direction: TransactionDirectionKey = transactionDirectionFromOrdinal(t.direction);
      return {
        key: `transaction-${t.id}`,
        id: t.id,
        date: t.transactionDate,
        kind: direction === "Income" ? "income" : "expense",
        direction,
        category: t.category,
        note: t.description ?? "—",
        amount: direction === "Income" ? t.amount : -t.amount,
        sourcePaymentId: t.sourcePaymentId,
        sourcePurchaseId: t.sourcePurchaseId,
        documentType: t.documentType,
        referenceId: t.referenceId,
      };
    })
    // Real instants, not strings — same reasoning as rangeStartMs/rangeEndMs below.
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const categoryOptions = [...new Set(allRows.map((r) => r.category))]
    .sort((a, b) => a.localeCompare(b, "az"))
    .map((c) => ({ value: c, label: c }));

  const term = search.trim().toLowerCase();
  const rows = allRows.filter((row) => {
    const rowMs = new Date(row.date).getTime();
    if (startDate && rowMs < rangeStartMs(startDate)) return false;
    if (endDate && rowMs > rangeEndMs(endDate)) return false;
    if (kindFilter !== "all" && row.kind !== kindFilter) return false;
    if (categoryFilter.length > 0 && !categoryFilter.includes(row.category)) return false;
    if (term && !row.category.toLowerCase().includes(term) && !row.note.toLowerCase().includes(term)) return false;
    return true;
  });

  const totalIncome = rows.reduce((sum, r) => (r.amount > 0 ? sum + r.amount : sum), 0);
  const totalExpense = rows.reduce((sum, r) => (r.amount < 0 ? sum + Math.abs(r.amount) : sum), 0);
  const net = totalIncome - totalExpense;
  const groups = groupByMonth(rows);

  // Paged client-side: totals and month headers stay computed over every filtered
  // row, only the visible rows are limited to the current page.
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(pageNumber, pageCount);
  const pageRowKeys = new Set(
    rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((row) => row.key),
  );
  const pageGroups = groups
    .map((group) => ({ ...group, pageRows: group.rows.filter((row) => pageRowKeys.has(row.key)) }))
    .filter((group) => group.pageRows.length > 0);

  const periodCaption = (() => {
    if (!startDate && !endDate) return "Bütün tarix";
    const from = startDate ? formatDate(startDate) : "əvvəldən";
    const to = endDate ? formatDate(endDate) : "bu günə";
    return `${from} – ${to}`;
  })();

  return (
    <div className="panel-page">
      <PageHeader title="Tranzaksiyalar" actions={<span className="ledger-badge">Avtomatik jurnal</span>}>
        Sakin ödənişləri avtomatik gəlir qeydi kimi düşür, ləğv edilən ödəniş isə geri qaytarma
        qeydi yaradır.
      </PageHeader>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      <TransactionFilters
        startDate={startDate}
        endDate={endDate}
        search={search}
        kindFilter={kindFilter}
        categoryFilter={categoryFilter}
        categoryOptions={categoryOptions}
        totalIncome={totalIncome}
        totalExpense={totalExpense}
        net={net}
        periodCaption={periodCaption}
        rowCount={rows.length}
        onStartDate={setStartDate}
        onEndDate={setEndDate}
        onSearch={setSearch}
        onKindFilter={setKindFilter}
        onCategoryFilter={setCategoryFilter}
      />

      <TransactionsTable
        loading={loading}
        rowCount={rows.length}
        pageGroups={pageGroups}
        categoryFilter={categoryFilter}
        categoryOptions={categoryOptions}
        creators={transactionCreators}
        currentPage={currentPage}
        pageCount={pageCount}
        onCategoryFilter={setCategoryFilter}
        onPageChange={setPageNumber}
        onOpenRow={setDocTarget}
      />

      <p className="ledger-note">
        Sakin/tədarükçü ödənişindən yaranan qeydlər avtomatikdir və silinə bilməz — ödəniş ləğv edildikdə əvvəlki
        qeyd silinmir, ona əks (geri qaytarma) qeydi əlavə olunur. Vendor/müqaviləyə bağlı olmayan birbaşa xərc və
        gəlirlər isə Xərclərin daxil edilməsi / Əlavə gəlirlər bölmələrindən əlavə olunur.
      </p>

      {docTarget && (
        <TransactionDocumentModal
          row={docTarget}
          accessToken={authToken}
          canUploadDocuments={canUploadDocuments}
          onClose={() => setDocTarget(null)}
        />
      )}
    </div>
  );
}
