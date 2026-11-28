import React, { useState } from "react";
import {
  ExternalLink,
  Keyboard,
  MapPin,
  Loader2,
  BookOpen,
  ShieldCheck,
  Target,
} from "lucide-react";
import { safeFetchJson } from "../lib/safeFetchJson";

const SHORTCUTS = [
  { key: "Alt + N", action: "Move to Next question" },
  { key: "Alt + P", action: "Move to Previous question" },
  { key: "Alt + F", action: "Flag / Unflag current question for Review Grid" },
  { key: "Alt + C", action: "Open / close TI-108 On-Screen Calculator" },
  { key: "Alt + V", action: "Open / close Exam Scratchpad" },
  { key: "1 – 4", action: "Select answer option A–D instantly" },
  { key: "Numpad / Enter", action: "Type & calculate rapidly inside TI-108 Calculator" },
];

export const PlaybookView: React.FC = () => {
  const [cityQuery, setCityQuery] = useState("Karachi");
  const [loadingMap, setLoadingMap] = useState(false);
  const [mapResult, setMapResult] = useState<{
    text: string;
    places: Array<{ title: string; uri: string }>;
  } | null>(null);
  const [mapError, setMapError] = useState("");

  const searchCenters = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setLoadingMap(true);
    setMapError("");
    try {
      const { ok, data } = await safeFetchJson<{
        text: string;
        places: Array<{ title: string; uri: string }>;
      }>("/api/ai/maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `Pearson VUE UCAT test centers near ${cityQuery.trim()}`,
        }),
      });
      if (!ok) throw new Error(data.error || "Could not look up test centers.");
      setMapResult(data);
    } catch (err: unknown) {
      setMapError(err instanceof Error ? err.message : "Test center lookup failed.");
    } finally {
      setLoadingMap(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Official UCAT Website Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400 font-semibold">
            Official Admissions Information
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            UCAT Playbook, Post-2025 Format & Official Consortium Portal
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Verify registration dates, bursaries, access arrangements, and official practice tests directly on the official UCAT Consortium website.
          </p>
        </div>
        <a
          href="https://www.ucat.ac.uk/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors shrink-0"
        >
          Visit Official UCAT Website
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      {/* Post-2025 Format & 15s Triage Rules */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
            <BookOpen className="w-4 h-4 text-sky-600" />
            <h3>Post-2025 4-Subtest Structure (2700 + SJT)</h3>
          </div>
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>Abstract Reasoning was permanently removed in 2025.</strong> Your cognitive score is now out of <strong>2700</strong> across three 300–900 subtests plus Situational Judgement Bands 1–4:
            </p>
            <ul className="space-y-2 list-disc pl-4">
              <li>
                <strong>Verbal Reasoning (VR):</strong> 44 Qs in 22 min (~30s/Q). Answer strictly from passage evidence; never bring outside biology or medical facts.
              </li>
              <li>
                <strong>Decision Making (DM):</strong> 35 Qs in 37 min (~63s/Q). 5-statement Yes/No syllogisms carry 2 marks (5/5 = 2, 4/5 = 1).
              </li>
              <li>
                <strong>Quantitative Reasoning (QR):</strong> 36 Qs in 26 min (~43s/Q). Bank fast table calculations and use TI-108 memory keys (M+, M-, MRC).
              </li>
              <li>
                <strong>Situational Judgement (SJT):</strong> 69 Qs in 26 min (~22s/Q). Graded Band 1–4 on GMC professionalism, patient safety, and honesty.
              </li>
            </ul>
          </div>
        </div>

        {/* Keyboard Shortcuts Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
            <Keyboard className="w-4 h-4 text-sky-600" />
            <h3>Pearson VUE Keyboard Shortcuts</h3>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {SHORTCUTS.map((s) => (
              <div key={s.key} className="py-2.5 flex items-center justify-between gap-4">
                <kbd className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                  {s.key}
                </kbd>
                <span className="text-slate-600 dark:text-slate-300 text-right">
                  {s.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Triage Discipline + AKU 2027 / MDCAT Guide */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
            <Target className="w-4 h-4 text-emerald-600" />
            <h3>The 15-Second Triage Rule</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Every UCAT question carries the same base mark—a monstrous 5-step QR rate problem is worth no more than a 15-second percentage lookup. If you do not see the exact path within 15 seconds, select your best estimate, press <kbd className="font-mono px-1 bg-slate-100 dark:bg-slate-800 rounded">Alt+F</kbd> to flag, and move cleanly with <kbd className="font-mono px-1 bg-slate-100 dark:bg-slate-800 rounded">Alt+N</kbd>. Zero negative marking means never leaving a blank.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            <h3>AKU 2027 & Dual-Track Strategy</h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Balancing UK/International UCAT with AKU / MDCAT? Treat UCAT Quantitative Reasoning and Decision Making as your high-intensity morning sprint (45 mins daily: 60s Calc Gym + 1 timed subtest drill), then keep afternoon hours dedicated to Biology/Chemistry/Science Reasoning. Keep a strict Time-Sink log of any question taking &gt;55s.
          </p>
        </div>
      </div>

      {/* Pearson VUE Test Center Locator via Google Maps Grounding */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
          <MapPin className="w-4 h-4 text-sky-600" />
          <h3>Pearson VUE Test Center Locator</h3>
        </div>
        <form onSubmit={searchCenters} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="Enter city (e.g., Karachi, Lahore, Islamabad, London, Dubai)..."
            className="flex-1 min-w-[220px] px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={loadingMap}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {loadingMap ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
            Find Test Centers
          </button>
        </form>

        {mapError && (
          <div className="text-xs text-rose-600 dark:text-rose-400">{mapError}</div>
        )}

        {mapResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {mapResult.text}
            </p>
            {mapResult.places.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                {mapResult.places.map((p, idx) => (
                  <a
                    key={idx}
                    href={p.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline py-1"
                  >
                    <span>{p.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
