"use client";

import { useState } from "react";
import { useAuth } from "../../lib/auth/AuthContext";
import { Segments } from "../shared/ui/Segments";
import { DebtsSegment } from "./DebtsSegment";
import { VendorsSegment } from "./VendorsSegment";

type Segment = "vendors" | "debts";

const SEGMENTS = [
  { value: "vendors", label: "Tədarükçülər" },
  { value: "debts", label: "Borclar" },
] as const;

/** Tədarükçülər səhifəsi — yalnız seqment seçimi. */
export function TedarukculerView() {
  const auth = useAuth();
  const [segment, setSegment] = useState<Segment>("vendors");

  if (auth.status !== "authenticated") return null;

  return (
    <div>
      <Segments label="Bölmə" value={segment} onChange={setSegment} options={SEGMENTS} />

      {segment === "vendors" ? <VendorsSegment /> : <DebtsSegment />}
    </div>
  );
}
