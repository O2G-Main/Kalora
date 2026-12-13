"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import type { TelemetrySnapshot } from "@/types/kalora";
import {
  buildLocalFallbackGuidance,
  isBackendLiveEnabled,
  requestAiGuidance,
  type AdvisorPersona,
  type GuidanceResponse,
} from "@/lib/kalora-api";

interface AiAdvisorPanelProps {
  snapshot: TelemetrySnapshot;
  demo: boolean;
}

export function AiAdvisorPanel({ snapshot, demo }: AiAdvisorPanelProps) {
  const [persona, setPersona] = useState<AdvisorPersona>("OPERATOR");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [guidance, setGuidance] = useState<GuidanceResponse | null>(null);

  if (!demo) {
    return null;
  }

  const activeGuidance = guidance ?? buildLocalFallbackGuidance(snapshot, persona);
  const live = isBackendLiveEnabled();
  const mlPred = snapshot.mlPrediction;
  const mlRiskPct = mlPred?.available ? Math.round(mlPred.anomalyRiskProb * 100) : null;

  async function handleAsk(nextPersona: AdvisorPersona) {
    setLoading(true);
    try {
      const res = await requestAiGuidance(snapshot, nextPersona, question);
      setGuidance(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel flex flex-col gap-4" aria-labelledby="ai-advisor-title">
      <div className="section-head flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h2 id="ai-advisor-title">Asisten Penjelasan Solver &amp; AI (Bahasa Indonesia)</h2>
          </div>
          <p>
            {live
              ? "Terhubung ke kalora-be · grounded pada solver deterministik"
              : "Pratinjau template deterministik lokal (set NEXT_PUBLIC_KALORA_SSE=true untuk kalora-be)"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="p0-segment" role="group" aria-label="Persona penjelasan">
            <button
              type="button"
              className={persona === "OPERATOR" ? "active" : undefined}
              onClick={() => {
                setPersona("OPERATOR");
                void handleAsk("OPERATOR");
              }}
            >
              Operator
            </button>
            <button
              type="button"
              className={persona === "SUPERVISOR" ? "active" : undefined}
              onClick={() => {
                setPersona("SUPERVISOR");
                void handleAsk("SUPERVISOR");
              }}
            >
              Supervisor
            </button>
          </div>
          <span className="status-tag status-neutral">
            {activeGuidance.mode}
          </span>
        </div>
      </div>

      <div className="rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-soft)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-sm">{activeGuidance.headline}</strong>
          <span className="text-[11px] text-[var(--muted)]">
            {activeGuidance.ruleVersion} · {activeGuidance.model}
          </span>
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">{activeGuidance.summary}</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-xs">
          {activeGuidance.actionSteps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-semibold text-[var(--accent)]">{idx + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <span className="text-[11px] text-[var(--muted)]">Skor Risiko Anomali ML</span>
          <div className="mt-1 text-lg font-semibold tabular-nums">
            {mlRiskPct !== null ? `${mlRiskPct}% (${mlPred?.predictedLabel})` : "Domain-A Ready"}
          </div>
        </div>
        <div className="rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <span className="text-[11px] text-[var(--muted)]">Model Terlatih (Colab / Go)</span>
          <div className="mt-1 text-xs font-semibold">
            {mlPred?.available ? mlPred.modelVersion : "kalora-domain-a-mlp-colab-v1.1"}
          </div>
        </div>
        <div className="rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <span className="text-[11px] text-[var(--muted)]">Validasi 5-Fold CV</span>
          <div className="mt-1 text-xs font-semibold">
            {mlPred?.available
              ? `${Math.round(mlPred.cvAccuracy * 1000) / 10}% Acc · F1 ${Math.round(mlPred.cvMacroF1 * 1000) / 10}%`
              : "Zenodo 96.1% · iGuzzini 93.8%"}
          </div>
        </div>
      </div>

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void handleAsk(persona);
        }}
      >
        <input
          type="text"
          className="sim-input flex-1 min-w-[220px]"
          value={question}
          maxLength={140}
          placeholder="Tanya konteks siklus ini (mis. kenapa zona Z3 lebih dingin?)"
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="feature-button" disabled={loading}>
          {loading ? "Memproses..." : "Minta Penjelasan"}
        </button>
      </form>

      <p className="feature-notice">{activeGuidance.cautionNote}</p>
    </section>
  );
}
