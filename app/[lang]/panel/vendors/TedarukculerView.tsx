"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { Segments } from "../shared/ui/Segments";
import { DebtsSegment } from "./DebtsSegment";
import { VendorsSegment } from "./VendorsSegment";

type Segment = "vendors" | "debts";

/** Tədarükçülər səhifəsi — yalnız seqment seçimi. */
export function TedarukculerView() {
  const auth = useAuth();
  const t = useTranslations("panel.vendors");
  const [segment, setSegment] = useState<Segment>("vendors");

  if (auth.status !== "authenticated") return null;

  return (
    <div>
      <Segments
        label={t("segments.label")}
        value={segment}
        onChange={setSegment}
        options={[
          { value: "vendors", label: t("segments.vendors") },
          { value: "debts", label: t("segments.debts") },
        ]}
      />

      {segment === "vendors" ? <VendorsSegment /> : <DebtsSegment />}
    </div>
  );
}
