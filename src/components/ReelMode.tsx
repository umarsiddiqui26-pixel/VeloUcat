import React, { useEffect, useRef, useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Flame,
  Sparkles,
} from "lucide-react";
import { SubtestCode, UCATQuestion } from "../types/ucat";
import { buildQuestionBatch, evaluateQuestionAttempt } from "../data/questionEngine";
import { QuestionStimulusView } from "./QuestionStimulusView";

interface ReelModeProps {
  totalReelSolved: number;
  onReelAnswered: (correct: boolean) => void;
  onAskTutor: (q: UCATQuestion) => void;
}

export const ReelMode: React.FC<ReelModeProps> = ({
  totalReelSolved,
  onReelAnswered,
  onAskTutor,
}) => {
  const [subtest, setSubtest] = useState<SubtestCode | "MIXED">("MIXED");
  const [cards, setCards] = useState<UCATQuestion[]>(() =>
    buildQuestionBatch("MIXED", 14).filter((q) => q.kind !== "dm-syllogism")
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState(0);
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  const feedRef = useRef<HTMLDivElement | null>(null);

  const switchFilter = (next: SubtestCode | "MIXED") => {
    setSubtest(next);
    const fresh = buildQuestionBatch(next, 14).filter((q) => q.kind !== "dm-syllogism");
    setCards(fresh.length > 0 ? fresh : buildQuestionBatch("QR", 12));
    setAnswers({});
    setActiveCardIdx(0);
    feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const appendMoreIfNearEnd = (idx: number) => {
    if (idx >= cards.length - 3) {
      const more = buildQuestionBatch(subtest, 10)
        .filter((q) => q.kind !== "dm-syllogism")
        .map((q, i) => ({ ...q, id: `${q.id}-reel-${Date.now()}-${i}` }));
      setCards((prev) => [...prev, ...more]);
    }
  };

  const scrollToCard = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(cards.length - 1, nextIdx));
    setActiveCardIdx(clamped);
    appendMoreIfNearEnd(clamped);
    const el = feedRef.current?.children[clamped] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleScroll = () => {
    const el = feedRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeCardIdx) {
      setActiveCardIdx(idx);
      appendMoreIfNearEnd(idx);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToCard(activeCardIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToCard(activeCardIdx - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCardIdx, cards.length]);

  const handlePick = (q: UCATQuestion, optIdx: number) => {
    if (answers[q.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
    const res = evaluateQuestionAttempt(q, optIdx, undefined, 15, false);
    setStreak((s) => (res.isCorrect ? s + 1 : 0));
    onReelAnswered(res.isCorrect);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Compact Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            UCAT Reel Feed — Swipe & Solve
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Swipe down (or scroll / arrow keys) like Reels to blast rapid-fire UCAT questions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 mr-1">
            <Flame className="w-3.5 h-3.5" />
            Streak {streak} · Total {totalReelSolved}
          </span>
          {(["MIXED", "VR", "DM", "QR", "SJT"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => switchFilter(code)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                subtest === code
                  ? "bg-sky-600 border-sky-600 text-white"
                  : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Vertical Scroll-Snap Reel Container */}
      <div className="relative">
        <div
          ref={feedRef}
          onScroll={handleScroll}
          className="h-[600px] overflow-y-auto snap-y snap-mandatory no-scrollbar rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950"
        >
          {cards.map((q, idx) => {
            const picked = answers[q.id];
            const answered = picked !== undefined;
            const isCorrect = answered && picked === q.correctIndex;

            return (
              <section
                key={q.id}
                className="h-[600px] snap-start p-5 sm:p-6 flex flex-col justify-between bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800"
              >
                <div className="space-y-3 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span>
                      REEL #{idx + 1} · {q.subtest}
                    </span>
                    <span>Target {q.targetSeconds}s</span>
                  </div>

                  <QuestionStimulusView question={q} compact />

                  <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {q.prompt}
                  </p>

                  <div className="space-y-2 pt-1">
                    {q.options?.map((opt, oIdx) => {
                      const isAns = q.correctIndex === oIdx;
                      let cls =
                        "border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70";
                      if (answered) {
                        if (isAns) {
                          cls =
                            "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium";
                        } else if (picked === oIdx) {
                          cls =
                            "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200";
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={answered}
                          onClick={() => handlePick(q, oIdx)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors flex items-start gap-2.5 ${cls}`}
                        >
                          <span className="font-mono font-bold opacity-60">
                            {oIdx + 1}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Instant Bottom Feedback + Swipe Cue */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  {answered ? (
                    <div className="flex-1 min-w-0 flex items-start gap-2 text-xs">
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {isCorrect ? "Clean hit!" : "Watch the trap:"}{" "}
                          <span className="font-normal text-slate-600 dark:text-slate-300">
                            {q.trapNote}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Tap an option, then swipe down for the next card.
                    </span>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {answered && (
                      <button
                        type="button"
                        onClick={() => onAskTutor(q)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Tutor
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => scrollToCard(idx + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                    >
                      Next Reel
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* Floating Quick Up/Down Buttons */}
        <div className="hidden sm:flex flex-col gap-1.5 absolute right-3 top-1/2 -translate-y-1/2 z-10">
          <button
            type="button"
            onClick={() => scrollToCard(activeCardIdx - 1)}
            disabled={activeCardIdx === 0}
            aria-label="Previous reel"
            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-sm disabled:opacity-40"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToCard(activeCardIdx + 1)}
            aria-label="Next reel"
            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-sm"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
