"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything, useCanPay } from "../../../lib/auth/roles";
import {
  activateContract,
  contractStatusFromOrdinal,
  deleteContract,
  exportContract,
  getContract,
  removeContractService,
  setContractServiceStatus,
  suspendContract,
  type ContractResponse,
  type ContractServiceResponse,
} from "../../../lib/api/contracts";
import {
  cancelVendorCharge,
  searchVendorCharges,
  type VendorChargeResponse,
} from "../../../lib/api/vendorCharges";
import {
  cancelCustomerCharge,
  customerChargeAsRow,
  searchCustomerCharges,
} from "../../../lib/api/customerCharges";
import { QueryComparisonType, type QueryFilter } from "../../../lib/api/buildings";
import { useCreatedBy, useCreatedByMap } from "../../shared/finance";
import { SignedDocumentsPanel } from "../../SignedDocuments";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useErrorMessages } from "../../shared/errors";
import { saveBlobAsFile } from "../../../lib/api/client";
import { ContractOverview } from "./ContractOverview";
import { ContractServices } from "./ContractServices";
import { ContractCharges } from "./ContractCharges";
import { PayChargeModal } from "./PayChargeModal";
import { ServiceFormModal } from "./ServiceFormModal";
import { DatesModal } from "./DatesModal";
import { TerminateModal } from "./TerminateModal";

/**
 * Müqavilə detal səhifəsi — yalnız data, əməliyyatlar və kompozisiya.
 * Bölmələr: ContractOverview, ContractServices, ContractCharges;
 * modallar ayrı fayllarda (bax: KOMPONENTLESDIRME.md, Mərhələ 3).
 */
export function MuqavileDetailView({ contractId }: { contractId: string }) {
  const auth = useAuth();
  const t = useTranslations("panel.contracts");
  const tc = useTranslations("panel.common");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages();
  const canManage = useCanDoEverything();
  const canMakePayments = useCanPay();
  const router = useRouter();
  const [contract, setContract] = useState<ContractResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [serviceForm, setServiceForm] = useState<{ service: ContractServiceResponse | null } | null>(null);
  const [payForm, setPayForm] = useState<VendorChargeResponse | null>(null);
  const [datesOpen, setDatesOpen] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);
  const [charges, setCharges] = useState<VendorChargeResponse[] | null>(null);
  const [chargesError, setChargesError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [hasDocument, setHasDocument] = useState(false);
  const createdBy = useCreatedBy(auth.status === "authenticated" ? auth.accessToken : "", "Contract", contractId);
  const serviceCreators = useCreatedByMap(auth.status === "authenticated" ? auth.accessToken : "", "ContractService");

  // A contract is either a vendor's (we owe) or a customer's (they owe us); the charges
  // list, cancel and pay calls follow that. Wait until the contract is known.
  const contractLoaded = contract !== null;
  const customerPartyId = contract?.customerId ?? null;

  const loadCharges = useCallback(() => {
    if (auth.status !== "authenticated" || !contractLoaded) return;
    // Borclar müqavilə üzrə filtrlənir — QueryFilter "contractId equals" (ordinal 0).
    const filters: QueryFilter[] = [
      { columnName: "contractId", comparison: QueryComparisonType.Equals, value: contractId },
    ];
    const request = customerPartyId
      ? searchCustomerCharges(auth.accessToken, { filters, pageSize: 50 }).then((res) =>
          res.items.map(customerChargeAsRow),
        )
      : searchVendorCharges(auth.accessToken, { filters, pageSize: 50 }).then((res) => res.items);
    request
      .then((items) => {
        setCharges(items);
        setChargesError(null);
      })
      .catch((err) => setChargesError(errorMessage(err)));
  }, [auth, contractId, contractLoaded, customerPartyId, errorMessage]);

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    getContract(auth.accessToken, contractId)
      .then((res) => {
        setContract(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, contractId, errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const reload = useCallback(() => {
    load();
    loadCharges();
  }, [load, loadCharges]);

  useEffect(() => {
    loadCharges();
  }, [loadCharges]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const { blob, fileName } = await exportContract(accessToken, contractId);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  if (error && !contract) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
        <Link className="panel-btn" href="/panel/contracts">
          {t("detail.back")}
        </Link>
      </div>
    );
  }

  if (!contract) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  const status = contractStatusFromOrdinal(contract.status);
  const isDraft = status === "Draft";

  async function handleDelete() {
    if (
      !(await confirm({
        message: t("detail.confirmDelete", { number: contract!.number }),
        tone: "danger",
      }))
    )
      return;
    setBusy(true);
    setError(null);
    try {
      await deleteContract(accessToken, contract!.id);
      router.push("/panel/contracts");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  async function handleRemoveService(service: ContractServiceResponse) {
    if (!(await confirm({ message: t("detail.confirmRemoveService", { name: service.name }), tone: "danger" })))
      return;
    void run(() => removeContractService(accessToken, contract!.id, service.id));
  }

  function handleToggleService(service: ContractServiceResponse) {
    void run(() => setContractServiceStatus(accessToken, contract!.id, service.id, !service.isActive));
  }

  async function handleCancelCharge(charge: VendorChargeResponse) {
    if (
      !(await confirm({
        message: t("detail.confirmCancelCharge", { description: charge.description ?? "" }),
        tone: "danger",
      }))
    )
      return;
    void run(() =>
      contract!.customerId
        ? cancelCustomerCharge(accessToken, charge.id)
        : cancelVendorCharge(accessToken, charge.id),
    );
  }

  return (
    <div className="purchase-detail">
      {error && <p className="form-error">{error}</p>}

      <ContractOverview
        contract={contract}
        canManage={canManage}
        busy={busy}
        createdBy={createdBy}
        onEditDates={() => setDatesOpen(true)}
        onActivate={() => run(() => activateContract(accessToken, contract.id))}
        onSuspend={() => run(() => suspendContract(accessToken, contract.id, null))}
        onTerminate={() => setTerminateOpen(true)}
        onDelete={handleDelete}
      />

      <ContractServices
        contract={contract}
        isDraft={isDraft}
        canManage={canManage}
        busy={busy}
        creators={serviceCreators}
        onAdd={() => setServiceForm({ service: null })}
        onEdit={(service) => setServiceForm({ service })}
        onRemove={handleRemoveService}
        onToggle={handleToggleService}
      />

      <ContractCharges
        charges={charges}
        chargesError={chargesError}
        canManage={canManage}
        canPay={canMakePayments}
        busy={busy}
        onPay={setPayForm}
        onCancel={handleCancelCharge}
      />

      <section className="data-table-wrap purchase-detail-card">
        {!hasDocument && canMakePayments && (
          <div className="form-actions" style={{ justifyContent: "flex-start", margin: "0 0 14px" }}>
            <button type="button" className="panel-btn panel-btn-sm" disabled={exporting} onClick={handleExport}>
              {exporting ? tc("loading") : t("detail.exportPdf")}
            </button>
          </div>
        )}
        <SignedDocumentsPanel
          accessToken={accessToken}
          target={{ contractId: contract.id }}
          canUpload={canMakePayments}
          onAttachmentsChange={(list) => setHasDocument(list.length > 0)}
        />
      </section>

      {serviceForm && (
        <ServiceFormModal
          contract={contract}
          service={serviceForm.service}
          onClose={() => setServiceForm(null)}
          onSaved={() => {
            setServiceForm(null);
            load();
          }}
        />
      )}

      {datesOpen && (
        <DatesModal
          contract={contract}
          onClose={() => setDatesOpen(false)}
          onSaved={() => {
            setDatesOpen(false);
            load();
          }}
        />
      )}

      {payForm && (
        <PayChargeModal
          charge={payForm}
          customer={Boolean(contract.customerId)}
          onClose={() => setPayForm(null)}
          onSaved={() => {
            setPayForm(null);
            reload();
          }}
        />
      )}

      {terminateOpen && (
        <TerminateModal
          contract={contract}
          onClose={() => setTerminateOpen(false)}
          onSaved={() => {
            setTerminateOpen(false);
            load();
          }}
        />
      )}
    </div>
  );
}
