"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cx } from "./ui";

const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "=", "+"];

export function Calculator({ onClose }: { onClose: () => void }) {
  const [expr, setExpr] = useState("");
  const [out, setOut] = useState("0");

  const press = (k: string) => {
    if (k === "=") {
      try {
        const safe = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
        if (!/^[\d+\-*/.() ]+$/.test(safe)) return;
        const v = Function(`"use strict";return (${safe})`)();
        setOut(String(Math.round(v * 1e8) / 1e8));
        setExpr(String(Math.round(v * 1e8) / 1e8));
      } catch {
        setOut("Error");
      }
      return;
    }
    setExpr((e) => e + k);
  };

  return (
    <div className="fixed bottom-24 right-6 z-50 w-64 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
      <div className="flex items-center justify-between bg-brand-700 px-3 py-2 text-sm font-semibold text-white">
        Calculator
        <button onClick={onClose} aria-label="Close calculator"><X className="h-4 w-4" /></button>
      </div>
      <div className="bg-slate-50 px-3 py-2 text-right">
        <div className="h-4 truncate text-xs text-muted">{expr || " "}</div>
        <div className="truncate text-2xl font-bold tabular-nums">{out}</div>
      </div>
      <div className="grid grid-cols-4 gap-1.5 p-2.5">
        <button onClick={() => { setExpr(""); setOut("0"); }} className="col-span-2 h-10 rounded-lg bg-red-50 text-sm font-bold text-red-600">C</button>
        <button onClick={() => setExpr((e) => e.slice(0, -1))} className="col-span-2 h-10 rounded-lg bg-slate-100 text-sm font-bold">⌫</button>
        {KEYS.map((k) => (
          <button key={k} onClick={() => press(k)} className={cx("h-10 rounded-lg text-sm font-bold", "÷×−+=".includes(k) ? "bg-brand-600 text-white" : "bg-slate-100 hover:bg-slate-200")}>{k}</button>
        ))}
      </div>
    </div>
  );
}
