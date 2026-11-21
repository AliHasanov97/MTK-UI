"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../lib/auth/roles";
import { QueryComparisonType, type QueryFilter } from "../../../lib/api/buildings";
import { createTransaction, createOneTimeServiceExpense } from "../../../lib/api/payments";
import { uploadFileAttachment } from "../../../lib/api/fileAttachments";
import {
  searchContracts,
  getContract,
  contractStatusToOrdinal,
  billingPeriodFromOrdinal,
  type ContractServiceResponse,
} from "../../../lib/api/contracts";
import { searchVendors, type VendorListResult } from "../../../lib/api/vendors";
import { SearchableSelect } from "../../SearchableSelect";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { PageHeader } from "../../shared/ui/PageHeader";

// Recurring costs that already have a vendor/contract behind them (AzərIşıq,
// Sukanal, Azəriqaz subscriptions, etc.) should go through Tədarükçülər instead —
// this list is for the ad-hoc amounts that don't deserve a full vendor record.
// `value` backend-ə gedən kateqoriya mətnidir, `key` isə tərcümə açarıdır.
const EXPENSE_CATEGORIES = [
  { value: "AzərIşıq (elektrik)", key: "electricity" },
  { value: "Sukanal (su)", key: "water" },
  { value: "Azəriqaz (qaz)", key: "gas" },
  { value: "İstilik", key: "heating" },
  { value: "Zibil daşınması", key: "garbage" },
  { value: "Təmizlik xidməti", key: "cleaning" },
  { value: "Mühafizə / təhlükəsizlik", key: "security" },
  { value: "Lift xidməti", key: "elevator" },
  { value: "Cari təmir", key: "currentRepair" },
  { value: "Əsaslı təmir", key: "majorRepair" },
  { value: "Həyətin abadlaşdırılması", key: "yard" },
  { value: "Bank xidmət haqqı", key: "bankFee" },
  { value: "Sığorta", key: "insurance" },
  { value: "Hüquqi / mühasibat xidməti", key: "legal" },
  { value: "Ofis xərcləri", key: "office" },
  { value: "Digər", key: "other" },
] as const;

const OTHER_CATEGORY = "Digər";
type Mode = "contract" | "freeform";

export function XerclerView() {
  const t = useTranslations("panel.finance.expenses");
  const [mode, setMode] = useState<Mode>("contract");
  const canManage = useCanDoEverything();

  return (
    <div className="panel-page">
      <PageHeader title={t("title")}>
        {mode === "contract" ? t("leadContract") : t("leadFreeform")}
      </PageHeader>

      {!canManage ? (
        <p className="panel-page-lead">
          {t("readOnly")}
        </p>
      ) : (
        <>
          <div className="ledger-segmented xerc-tab-switch" role="group" aria-label={t("modeAria")}>
            <button
              type="button"
              aria-pressed={mode === "contract"}
              className={mode === "contract" ? "active" : ""}
              onClick={() => setMode("contract")}
            >
              {t("tabContract")}
            </button>
            <button
              type="button"
              aria-pressed={mode === "freeform"}
              className={mode === "freeform" ? "active" : ""}
              onClick={() => setMode("freeform")}
            >
              {t("tabFreeform")}
            </button>
          </div>

          {mode === "contract" ? <ContractServiceExpenseForm /> : <FreeformExpenseForm />}
        </>
      )}
    </div>
  );
}

type OneTimeServiceOption = {
  contractId: string;
  contractNumber: string;
  service: ContractServiceResponse;
};

function ContractServiceExpenseForm() {
  const t = useTranslations("panel.finance.expenses");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();

  const [vendors, setVendors] = useState<VendorListResult[] | null>(null);
  const [vendorId, setVendorId] = useState("");

  // The vendor's active contracts have no UI of their own — a vendor almost
  // always has one, and picking it separately was a pointless extra click.
  // Instead every active contract's OneTime services are fetched and flattened
  // into one picker, keyed by service id (each option remembers its own
  // contractId for submit).
  // null = not loaded yet (still loading, or no vendor picked); [] = loaded, empty.
  const [serviceOptions, setServiceOptions] = useState<OneTimeServiceOption[] | null>(null);
  const [serviceId, setServiceId] = useState("");

  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchVendors(auth.accessToken, { pageSize: 200 })
      .then((res) => setVendors(res.vendors.filter((v) => v.isActive)))
      .catch((err) => setFormError(errorMessage(err)));
  }, [auth, errorMessage]);

  // Cleared state (serviceOptions/service/amount) lives in selectVendor, the
  // only place vendorId changes from user action — this callback only fetches.
  const loadServiceOptions = useCallback(() => {
    if (auth.status !== "authenticated" || !vendorId) return;
    const filters: QueryFilter[] = [
      { columnName: "vendorId", comparison: QueryComparisonType.Equals, value: vendorId },
      { columnName: "status", comparison: QueryComparisonType.Equals, value: contractStatusToOrdinal("Active") },
    ];
    searchContracts(auth.accessToken, { filters, pageSize: 100 })
      .then((res) =>
        Promise.all(res.contracts.map((c) => getContract(auth.accessToken, c.id))),
      )
      .then((fullContracts) => {
        const options = fullContracts.flatMap((c) =>
          c.services
            .filter((s) => s.isActive && billingPeriodFromOrdinal(s.billingPeriod) === "OneTime")
            .map((service) => ({ contractId: c.id, contractNumber: c.number, service })),
        );
        setServiceOptions(options);
      })
      .catch((err) => setFormError(errorMessage(err)));
  }, [auth, vendorId, errorMessage]);

  useEffect(() => {
    loadServiceOptions();
  }, [loadServiceOptions]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  // Multiple active contracts for the same vendor is rare — only then is the
  // contract number worth showing, to tell apart same-named services.
  const multipleContracts = new Set((serviceOptions ?? []).map((o) => o.contractId)).size > 1;

  function selectVendor(value: string) {
    setVendorId(value);
    setServiceOptions(null);
    setServiceId("");
    setAmount("");
  }

  function selectService(id: string) {
    setServiceId(id);
    const option = serviceOptions?.find((o) => o.service.id === id);
    // Xidmətin qiyməti əvvəlcədən bəlli olmaya bilər (0) — onda admin özü yazır.
    setAmount(option && option.service.unitPrice > 0 ? String(option.service.unitPrice) : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const selected = serviceOptions?.find((o) => o.service.id === serviceId);
    if (!selected) {
      setFormError(t("errors.serviceRequired"));
      return;
    }
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setFormError(t("errors.amountPositive"));
      return;
    }

    setSaving(true);
    setFormError(null);
    setSavedMessage(null);
    try {
      await createOneTimeServiceExpense(accessToken, {
        contractId: selected.contractId,
        contractServiceId: selected.service.id,
        amount: numericAmount,
        paymentMethod: "Cash",
        notes: notes || null,
      });
      if (file) {
        // Best-effort: the expense is already recorded and settled, so a failed
        // upload here shouldn't read as if the whole entry failed. Attached to
        // the contract (the charge itself has no attachment target of its own).
        await uploadFileAttachment(accessToken, file, { contractId: selected.contractId }).catch(() => {});
      }
      setSavedMessage(t("savedContract", { name: selected.service.name, amount: fmt.money(numericAmount) }));
      setAmount("");
      setNotes("");
      setServiceId("");
      setFile(null);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel-card">
      <h4>{t("contractTitle")}</h4>
      <form onSubmit={handleSubmit}>
        {formError && <p className="form-error">{formError}</p>}
        {savedMessage && <p className="form-success">{savedMessage}</p>}

        <div className="form-field">
          <label htmlFor="expense-vendor">{t("vendor")}</label>
          {vendors === null ? (
            <p className="panel-page-lead">{t("vendorsLoading")}</p>
          ) : vendors.length === 0 ? (
            <p className="panel-page-lead">
              {t("noVendors")}
            </p>
          ) : (
            <SearchableSelect
              options={vendors.map((v) => ({ value: v.id, label: v.name, sublabel: v.voen ?? undefined }))}
              value={vendorId}
              onChange={selectVendor}
              placeholder={t("vendorPlaceholder")}
            />
          )}
        </div>

        {vendorId && (
          <div className="form-field">
            <label htmlFor="expense-service">{t("oneTimeService")}</label>
            {serviceOptions === null ? (
              <p className="panel-page-lead">{t("servicesLoading")}</p>
            ) : serviceOptions.length === 0 ? (
              <p className="panel-page-lead">
                {t("noServices")}
              </p>
            ) : (
              <select
                id="expense-service"
                value={serviceId}
                onChange={(e) => selectService(e.target.value)}
                required
              >
                <option value="">{t("servicePlaceholder")}</option>
                {serviceOptions.map((o) => (
                  <option key={o.service.id} value={o.service.id}>
                    {o.service.name}
                    {o.service.unitPrice > 0 ? ` — ${fmt.money(o.service.unitPrice)}` : ""}
                    {multipleContracts ? ` (${o.contractNumber})` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {serviceId && (
          <>
            <div className="form-field">
              <label htmlFor="expense-amount">{t("amountLabel")}</label>
              <input
                id="expense-amount"
                type="number"
                min={0.01}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="expense-notes">{t("notesOptional")}</label>
              <input id="expense-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="form-field">
              <label htmlFor="expense-file">{t("invoiceDoc")}</label>
              <input
                id="expense-file"
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
                {saving ? tc("saving") : t("submit")}
              </button>
            </div>
          </>
        )}
      </form>
    </section>
  );
}

function FreeformExpenseForm() {
  const t = useTranslations("panel.finance.expenses");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();

  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0].value);
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  if (auth.status !== "authenticated") return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (auth.status !== "authenticated") return;

    const finalCategory = category === OTHER_CATEGORY ? customCategory.trim() : category;
    if (!finalCategory) {
      setFormError(t("errors.categoryRequired"));
      return;
    }
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setFormError(t("errors.amountPositive"));
      return;
    }

    setSaving(true);
    setFormError(null);
    setSavedMessage(null);
    try {
      const transactionId = await createTransaction(auth.accessToken, {
        direction: "Expense",
        category: finalCategory,
        amount: numericAmount,
        description: description || null,
      });
      if (file) {
        await uploadFileAttachment(auth.accessToken, file, { transactionId }).catch(() => {});
      }
      const option = EXPENSE_CATEGORIES.find((c) => c.value === category);
      const displayCategory =
        category === OTHER_CATEGORY || !option ? finalCategory : t(`categories.${option.key}`);
      setSavedMessage(t("savedFreeform", { category: displayCategory, amount: fmt.money(numericAmount) }));
      setAmount("");
      setDescription("");
      setFile(null);
      if (category === OTHER_CATEGORY) setCustomCategory("");
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel-card">
      <h4>{t("freeformTitle")}</h4>
      <form onSubmit={handleSubmit}>
        {formError && <p className="form-error">{formError}</p>}
        {savedMessage && <p className="form-success">{savedMessage}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="expense-category">{t("category")}</label>
            <select id="expense-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {t(`categories.${c.key}`)}
                </option>
              ))}
            </select>
          </div>
          {category === OTHER_CATEGORY && (
            <div className="form-field">
              <label htmlFor="expense-custom-category">{t("categoryName")}</label>
              <input
                id="expense-custom-category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder={t("customCategoryPlaceholder")}
                required
              />
            </div>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="expense-amount-freeform">{t("amountLabel")}</label>
          <input
            id="expense-amount-freeform"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="expense-notes-freeform">{t("notesOptional")}</label>
          <input id="expense-notes-freeform" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="expense-file-freeform">{t("invoiceDoc")}</label>
          <input
            id="expense-file-freeform"
            type="file"
            accept="application/pdf,image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? tc("saving") : t("submit")}
          </button>
        </div>
      </form>
    </section>
  );
}
