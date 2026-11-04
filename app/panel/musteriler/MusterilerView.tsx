"use client";

import { useState } from "react";
import { useAuth } from "../../lib/auth/AuthContext";
import { Segments } from "../shared/ui/Segments";
import { CustomersSegment } from "./CustomersSegment";
import { DebtsSegment } from "./DebtsSegment";

type Segment = "customers" | "debts";

const SEGMENTS = [
  { value: "customers", label: "Müştərilər" },
  { value: "debts", label: "Borclar" },
] as const;

/** Müştərilər səhifəsi — yalnız seqment seçimi. */
export function MusterilerView() {
  const auth = useAuth();
  const [segment, setSegment] = useState<Segment>("customers");

  if (auth.status !== "authenticated") return null;

  return (
    <div>
      <Segments label="Bölmə" value={segment} onChange={setSegment} options={SEGMENTS} />

      {segment === "customers" ? <CustomersSegment /> : <DebtsSegment />}
    </div>
  );
}
