"use client";

// The 3D graphics setting, shown in the MENU under Sound.

import { useEffect, useState } from "react";
import { getQualityChoice, onQualityChange, setQualityChoice, type QualityChoice } from "@/lib/quality";

const CHOICES: { id: QualityChoice; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

export default function GraphicsControls() {
  const [q, setQ] = useState<QualityChoice>("auto");
  useEffect(() => {
    setQ(getQualityChoice());
    return onQualityChange(() => setQ(getQualityChoice()));
  }, []);
  return (
    <div className="panel mb-2 space-y-2" data-testid="graphics-controls">
      <div className="flex items-center justify-between gap-2">
        <span className="label">3D graphics</span>
        <div className="flex gap-1" role="radiogroup" aria-label="3D graphics quality">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={q === c.id}
              className={`btn px-2 py-1 text-xs ${q === c.id ? "border-gold text-gold" : ""}`}
              onClick={() => setQualityChoice(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted">Auto lowers the glow and sharpness by itself when the game runs slowly. Low is best for older phones.</p>
    </div>
  );
}
