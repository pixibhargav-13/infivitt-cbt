"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";

type Tone = "success" | "error" | "info";
interface T { id: number; text: string; tone: Tone; ms: number }

let listeners: ((t: T) => void)[] = [];
let n = 0;

export function toast(text: string, tone: Tone = "success", ms = 3200) {
  const t = { id: ++n, text, tone, ms };
  listeners.forEach((l) => l(t));
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const l = (t: T) => {
      setItems((s) => [...s, t]);
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== t.id)), t.ms);
    };
    listeners.push(l);
    return () => {
      listeners = listeners.filter((x) => x !== l);
    };
  }, []);
  return (
    <div className="no-print pointer-events-none fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex max-w-md select-text items-center gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm font-medium shadow-lg shadow-brand-900/10">
          {t.tone === "success" ? <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" /> : t.tone === "error" ? <XCircle className="h-4.5 w-4.5 text-red-600" /> : <Info className="h-4.5 w-4.5 text-brand-600" />}
          {t.text}
        </div>
      ))}
    </div>
  );
}
