"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  BILLING_PERIODS_ORDERED,
  addContractService,
  billingPeriodFromOrdinal,
  updateContractService,
  type BillingPeriodKey,
  type ContractResponse,
  type ContractServiceResponse,
} from "../../../lib/api/contracts";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { useErrorMessages } from "../../shared/errors";
import { FormActions } from "../../shared/ui/FormActions";

const dateOnly = (iso: string) => iso.slice(0, 10);

export function ServiceFormModal({
  contract,
  service,
  onClose,
  onSaved,
}: {
  contract: ContractResponse;
  service: ContractServiceResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.contracts");
  const errorMessage = useErrorMessages();
  const [name, setName] = useState(service?.name ?? "");
  const initialPeriod = service ? billingPeriodFromOrdinal(service.billingPeriod) : "Monthly";
  // Two shapes: a recurring service bills itself on a schedule (needs a period + optional
  // date range), a one-time service (repairs etc.) doesn't — its price often isn't even
  // known yet, so it's left blank here and filled in when the actual charge is raised.
  const [isOneTime, setIsOneTime] = useState(initialPeriod === "OneTime");
  const [recurringPeriod, setRecurringPeriod] = useState<Exclude<BillingPeriodKey, "OneTime">>(
    initialPeriod === "OneTime" ? "Monthly" : initialPeriod,
  );
  const [unitPrice, setUnitPrice] = useState(service && service.unitPrice > 0 ? String(service.unitPrice) : "");
  const [paymentTermDays, setPaymentTermDays] = useState(
    service?.paymentTermDays != null ? String(service.paymentTermDays) : "",
  );
  const [description, setDescription] = useState(service?.description ?? "");
  const [serviceStartDate, setServiceStartDate] = useState(
    service?.serviceStartDate ? dateOnly(service.serviceStartDate) : "",
  );
  const [serviceEndDate, setServiceEndDate] = useState(
    service?.serviceEndDate ? dateOnly(service.serviceEndDate) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const price = unitPrice ? Number(unitPrice) : 0;
    if (Number.isNaN(price) || price < 0) {
      setError(t("serviceForm.negativePrice"));
      return;
    }
    if (!isOneTime && !unitPrice) {
      setError(t("serviceForm.priceRequired"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const request = {
        name,
        unitPrice: price,
        billingPeriod: isOneTime ? ("OneTime" as const) : recurringPeriod,
        paymentTermDays: paymentTermDays ? Number(paymentTermDays) : null,
        description: description || null,
        serviceStartDate: isOneTime ? null : serviceStartDate || null,
        serviceEndDate: isOneTime ? null : serviceEndDate || null,
      };

      if (service) {
        await updateContractService(accessToken, contract.id, service.id, request);
      } else {
        await addContractService(accessToken, contract.id, request);
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={service ? t("serviceForm.editTitle") : t("serviceForm.createTitle")} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="service-name">{t("serviceForm.name")}</label>
          <input
            id="service-name"
            required
            placeholder={t("serviceForm.namePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="service-kind">{t("serviceForm.kind")}</label>
          <select
            id="service-kind"
            value={isOneTime ? "onetime" : "recurring"}
            onChange={(e) => setIsOneTime(e.target.value === "onetime")}
          >
            <option value="recurring">{t("serviceForm.recurringOption")}</option>
            <option value="onetime">{t("serviceForm.oneTimeOption")}</option>
          </select>
        </div>

        {isOneTime ? (
          <div className="form-field">
            <label htmlFor="service-price">{t("serviceForm.priceOptional")}</label>
            <input
              id="service-price"
              type="number"
              min={0}
              step="0.01"
              placeholder={t("serviceForm.priceOptionalPlaceholder")}
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
            />
          </div>
        ) : (
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="service-price">{t("serviceForm.price")}</label>
              <input
                id="service-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="service-period">{t("serviceForm.billingPeriod")}</label>
              <select
                id="service-period"
                value={recurringPeriod}
                onChange={(e) => setRecurringPeriod(e.target.value as Exclude<BillingPeriodKey, "OneTime">)}
              >
                {BILLING_PERIODS_ORDERED.filter((key) => key !== "OneTime").map((key) => (
                  <option key={key} value={key}>
                    {t(`billingPeriod.${key}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="service-term">{t("serviceForm.paymentTerm")}</label>
          <input
            id="service-term"
            type="number"
            min={0}
            step="1"
            value={paymentTermDays}
            onChange={(e) => setPaymentTermDays(e.target.value)}
          />
        </div>

        {!isOneTime && (
          <>
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="service-start">{t("serviceForm.startOptional")}</label>
                <DateInput
                  id="service-start"
                  value={serviceStartDate}
                  onChange={(e) => setServiceStartDate(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="service-end">{t("serviceForm.endOptional")}</label>
                <DateInput
                  id="service-end"
                  value={serviceEndDate}
                  onChange={(e) => setServiceEndDate(e.target.value)}
                />
              </div>
            </div>
            <p className="panel-page-lead" style={{ margin: "0 0 14px" }}>
              {t("serviceForm.datesHint")}
            </p>
          </>
        )}

        <div className="form-field">
          <label htmlFor="service-description">{t("serviceForm.description")}</label>
          <input
            id="service-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <FormActions
          onCancel={onClose}
          saving={saving}
          submitLabel={service ? t("serviceForm.save") : t("serviceForm.add")}
        />
      </form>
    </Modal>
  );
}
