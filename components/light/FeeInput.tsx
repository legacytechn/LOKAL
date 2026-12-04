"use client";

import { useEffect, useState } from "react";
import { field, lbl, naira } from "./form";

const commas = (s: string) => (s === "" ? "" : Number(s).toLocaleString("en-NG"));

export function MoneyInput({ label, value, onChange, required }: { label: string; value: string | number; onChange: (v: string) => void; required?: boolean }) {
  return (
    <div>
      <label className={lbl}>{label}</label>
      <input className={field} inputMode="numeric" required={required} value={commas(String(value ?? ""))} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
    </div>
  );
}

export function FeeField({ label, value, price, onChange }: { label: string; value: string | number; price: number; onChange: (v: string) => void }) {
  const [mode, setMode] = useState<"naira" | "pct">("naira");
  const [pct, setPct] = useState("");
  const n = Number(value) || 0;

  useEffect(() => {
    if (mode === "pct") onChange(String(Math.round((price * (+pct || 0)) / 100)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price, pct, mode]);

  function toPct() {
    setPct(price > 0 ? String(Math.round((n / price) * 10000) / 100) : "");
    setMode("pct");
  }

  const on = "bg-[#3d6b50] text-[#f3ede0]";
  const off = "bg-[#faf7ef] text-[#6b7a70] hover:text-[#13372d]";

  return (
    <div>
      <label className={lbl}>{label}</label>
      <div className="flex">
        <input
          className={`${field} min-w-0 flex-1`}
          inputMode="decimal"
          value={mode === "naira" ? commas(String(value ?? "")) : pct}
          onChange={(e) => {
            if (mode === "naira") return onChange(e.target.value.replace(/\D/g, ""));
            let v = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./, "$1");
            if (+v > 100) v = "100";
            setPct(v);
          }}
        />
        <div className="ml-2 flex h-14 shrink-0 overflow-hidden rounded-[3px] border border-[#e1dbca]">
          <button type="button" onClick={() => setMode("naira")} className={`w-12 text-[16px] ${mode === "naira" ? on : off}`}>₦</button>
          <button
            type="button"
            disabled={price <= 0 && mode === "naira"}
            title={price <= 0 ? "Enter the price first" : ""}
            onClick={toPct}
            className={`w-12 text-[16px] disabled:opacity-40 ${mode === "pct" ? on : off}`}
          >
            %
          </button>
        </div>
      </div>
      {mode === "pct" && <p className="mt-2 text-[12px] text-[#6b7a70]">= {naira(n)} ({pct || 0}% of {naira(price)})</p>}
    </div>
  );
}
