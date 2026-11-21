"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useCanDoEverything } from "../../../lib/auth/roles";
import {
  cancelPurchase,
  searchPurchases,
  type SearchPurchasesResult,
  type PurchaseResponse,
} from "../../../lib/api/purchases-client";
import { CreatePurchaseModal } from "./CreatePurchaseModal";
import { useConfirm } from "../../../components/ConfirmDialog";
import { EntityLink, entityHref } from "../../EntityLinks";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { Pagination } from "../../shared/ui/Pagination";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { TableActions } from "../../shared/ui/TableActions";

const PAGE_SIZE = 12;
export function SalinmalarView() {
  const t = useTranslations("panel.finance.purchases");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
  const authToken = useAccessToken();
  const confirm = useConfirm();
  const canManage = useCanDoEverything();
  const router = useRouter();
  const [purchases, setPurchases] = useState<PurchaseResponse[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const filterSignature = JSON.stringify(searchTerm);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (!authToken) return;
    searchPurchases(authToken, {
      searchTerm: searchTerm || undefined,
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res: SearchPurchasesResult) => {
        setPurchases(res.purchases);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, searchTerm, pageNumber, reloadKey, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;

  if (error && !purchases) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  async function handleCancel(purchase: PurchaseResponse) {
    if (!(await confirm(t("cancelConfirm")))) return;
    setCancellingId(purchase.id);
    setError(null);
    try {
      await cancelPurchase(accessToken, purchase.id);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCancellingId(null);
    }
  }

  const statusLabel = (status: number) =>
    t.has(`purchaseStatus.${status}`) ? t(`purchaseStatus.${status}`) : t("purchaseStatusUnknown");

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        {canManage && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setCreateOpen(true)}>
            {t("newPurchase")}
          </button>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      {!purchases ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table purchase-list-table">
            <thead>
              <tr>
                <th>{t("colInvoice")}</th>
                <th>{t("colVendor")}</th>
                <th>{t("colDate")}</th>
                <th>{t("colReceived")}</th>
                <th>{t("colStatus")}</th>
                <th>{t("colTotal")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={7}>{t("empty")}</td>
                </tr>
              )}
              {purchases.map((p) => (
                <tr key={p.id} className="data-table-row-clickable" tabIndex={0} role="link" aria-label={t("openDetailsAria", { invoice: p.invoiceNumber ?? t("purchaseFallback") })} onClick={(event) => { if (!(event.target as HTMLElement).closest("a,button")) router.push(`/panel/finance/charges/${p.id}`); }} onKeyDown={(event) => { if (event.key === "Enter" && !(event.target as HTMLElement).closest("a,button")) router.push(`/panel/finance/charges/${p.id}`); }}>
                  <td>
                    <Link className="owner-link" href={`/panel/finance/charges/${p.id}`}>
                      {p.invoiceNumber ?? tc("emptyValue")}
                    </Link>
                  </td>
                  <td><EntityLink href={entityHref.vendor(p.vendorId)}>{p.vendorName}</EntityLink></td>
                  <td>{fmt.date(p.purchaseDate)}</td>
                  <td>{fmt.date(p.receivedOnUtc)}</td>
                  <td>
                    <span className={`panel-role-tag${p.status === 1 ? "" : " panel-role-tag-inactive"}`}>
                      {statusLabel(p.status)}
                    </span>
                  </td>
                  <td>
                    <span className="vendor-amount">
                      {fmt.money(p.totalAmount)}
                    </span>
                  </td>
                  <td>
                    <TableActions>
                      <Link className="panel-btn panel-btn-sm" href={`/panel/finance/charges/${p.id}`}>
                        {canManage && p.status === 0 ? tc("edit") : t("details")}
                      </Link>
                      {canManage && p.status === 0 && (
                        <button
                          type="button"
                          className="panel-btn panel-btn-sm panel-btn-danger"
                          disabled={cancellingId === p.id}
                          onClick={() => handleCancel(p)}
                        >
                          {cancellingId === p.id ? t("cancelling") : tc("cancel")}
                        </button>
                      )}
                    </TableActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={pageNumber} pageCount={pageCount} onChange={setPageNumber} label={t("totalCount", { count: totalCount, page: pageNumber, pages: pageCount })} />
        </div>
      )}

      {createOpen && (
        <CreatePurchaseModal
          onClose={() => setCreateOpen(false)}
          onSaved={(purchaseId) => {
            setCreateOpen(false);
            setReloadKey((k) => k + 1);
            if (purchaseId) router.push(`/panel/finance/charges/${purchaseId}`);
          }}
        />
      )}
    </div>
  );
}
