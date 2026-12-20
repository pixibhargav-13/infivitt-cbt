"use client";

const GROUPS: { label: string; keys: string[] }[] = [
  { label: "Maths", keys: ["√", "∛", "π", "×", "÷", "±", "°", "∞", "≤", "≥", "≠", "≈", "→", "⇒", "∠", "△"] },
  { label: "Powers and Greek", keys: ["²", "³", "ⁿ", "½", "⅓", "¼", "₁", "₂", "θ", "α", "β", "λ", "μ", "Δ", "Σ", "Ω"] },
];

/** On-screen keys for maths symbols that are slow to type on a normal keyboard. */
export function SymbolKeypad({ onInsert }: { onInsert: (symbol: string) => void }) {
  return (
    <div className="mt-3 space-y-2">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <p className="mb-1 text-xs font-semibold text-muted">{g.label}</p>
          <div className="grid max-w-xl grid-cols-8 gap-1.5">
            {g.keys.map((k) => (
              <button
                key={k}
                type="button"
                aria-label={`Insert ${k}`}
                // Keep the caret in the answer box so the symbol lands where the student was typing.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onInsert(k)}
                className="h-10 rounded-lg bg-slate-100 text-base font-bold hover:bg-slate-200"
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
