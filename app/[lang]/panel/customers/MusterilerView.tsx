"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { Segments } from "../shared/ui/Segments";
import { CustomersSegment } from "./CustomersSegment";
import { DebtsSegment } from "./DebtsSegment";

type Segment = "customers" | "debts";

/** Müştərilər səhifəsi — yalnız seqment seçimi. */
export function MusterilerView() {
  const auth = useAuth();
  const t = useTranslations("panel.customers");
  const [segment, setSegment] = useState<Segment>("customers");

  if (auth.status !== "authenticated") return null;

  return (
    <div>
      <Segments
        label={t("segments.label")}
        value={segment}
        onChange={setSegment}
        options={[
          { value: "customers", label: t("segments.customers") },
          { value: "debts", label: t("segments.debts") },
        ]}
      />

      {segment === "customers" ? <CustomersSegment /> : <DebtsSegment />}
    </div>
  );
}
