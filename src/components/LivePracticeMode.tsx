import React, { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
  Loader2,
  Flame,
  Calculator,
} from "lucide-react";
import { SubtestCode, UCATQuestion } from "../types/ucat";
import {
  buildQuestionBatch,
  evaluateQuestionAttempt,
  MOTIVATIONAL_QUOTES,
} from "../data/questionEngine";
import { QuestionStimulusView } from "./QuestionStimulusView";
import { AITutorPanel } from "./AITutorPanel";
import { safeFetchJson } from "../lib/safeFetchJson";

interface LivePracticeModeProps {
  userUid: string | null;
  onOpenCalculator: () => void;
  onRecordQuestionSolved: (correct: boolean, subtest: SubtestCode) => void;
}

export const LivePracticeMode: React.FC<LivePracticeModeProps> = ({
  userUid,
  onOpenCalculator,
  onRecordQuestionSolved,
}) => {
  const [subtest, setSubtest] = useState<SubtestCode | "MIXED">("MIXED");
  const [queue, setQueue] = useState<UCATQuestion[]>(() =>
    buildQuestionBatch("MIXED", 12)
  );
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | undefined>(undefined);
  const [syllogismChoices, setSyllogismChoices] = useState<
    ("Yes" | "No" | null)[]
  >([]);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [marksLabel, setMarksLabel] = useState("");
  const [streak, setStreak] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");

  const activeQ = queue[idx] || queue[0];

  const switchSubtest = (next: SubtestCode | "MIXED") => {
    setSubtest(next);
    const fresh = buildQuestionBatch(next, 12);
    setQueue(fresh);
    setIdx(0);
    resetSelection();
  };

  const resetSelection = () => {
    setSelectedOpt(undefined);
    setSyllogismChoices([]);
    setSubmitted(false);
    setIsCorrect(null);
    setMarksLabel("");
  };

  const handleSelectMcq = (optIdx: number) => {
    if (submitted || !activeQ) return;
    setSelectedOpt(optIdx);
    const res = evaluateQuestionAttempt(activeQ, optIdx, undefined, 20, false);
    setSubmitted(true);
    setIsCorrect(res.isCorrect);
    setMarksLabel(`${res.marksEarned}/${res.maxMarks} marks`);
    setStreak((prev) => (res.isCorrect ? prev + 1 : 0));
    setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    onRecordQuestionSolved(res.isCorrect, activeQ.subtest);
  };

  const handleCheckSyllogism = () => {
    if (submitted || !activeQ || !activeQ.statements) return;
    const res = evaluateQuestionAttempt(
      activeQ,
      undefined,
      syllogismChoices,
      30,
      false
    );
    setSubmitted(true);
    setIsCorrect(res.isCorrect);
    setMarksLabel(`${res.marksEarned}/2 marks`);
    setStreak((prev) => (res.isCorrect ? prev + 1 : 0));
    setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    onRecordQuestionSolved(res.isCorrect, activeQ.subtest);
  };

  const nextQuestion = () => {
    resetSelection();
    if (idx + 1 < queue.length) {
      setIdx(idx + 1);
    } else {
      setQueue(buildQuestionBatch(subtest, 12));
      setIdx(0);
    }
  };

  const generateFreshAIQuestion = async () => {
    const targetSub: "VR" | "DM" | "SJT" =
      subtest === "QR" || subtest === "MIXED" ? "DM" : subtest;
    setGenerating(true);
    setGenError("");
    try {
      const { ok, data } = await safeFetchJson<{
        passageTitle?: string;
        stimulus?: string;
        questions?: any[];
      }>("/api/ai/generate-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subtest: targetSub }),
      });
      if (!ok || !Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error(data.error || "Could not generate a fresh question.");
      }

      const generated: UCATQuestion[] = data.questions.map((q: any, qNum: number) => ({
        id: `ai-${Date.now()}-${qNum}`,
        subtest: targetSub,
        kind: targetSub === "SJT" ? "sjt-rating" : targetSub === "VR" ? "vr-mcq" : "dm-mcq",
        passageTitle: data.passageTitle || `AI Fresh ${targetSub} Set`,
        stimulus: data.stimulus || "",
        prompt: q.prompt,
        options: q.options,
        correctIndex: Math.max(0, Math.min((q.options?.length || 4) - 1, Number(q.correctIndex) || 0)),
        explanation: q.explanation,
        trapNote: q.trapNote,
        targetSeconds: targetSub === "VR" ? 30 : targetSub === "DM" ? 55 : 22,
      }));

      setQueue((prev) => [
        ...prev.slice(0, idx + 1),
        ...generated,
        ...prev.slice(idx + 1),
      ]);
      setIdx(idx + 1);
      resetSelection();
    } catch (err: unknown) {
      setGenError(err instanceof Error ? err.message : "Failed generating AI question.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Subtest Selector & Mascot Encouragement Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/src/assets/images/study_mascot_owl_1795889451110.jpg"
            alt="VeloUCAT Study Owl Mascot"
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 mascot-float shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-mono tabular-nums">Live Streak: {streak}</span>
              <span className="text-slate-400">·</span>
              <span className="text-sky-600 dark:text-sky-400">Instant Feedback Mode</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              "{MOTIVATIONAL_QUOTES[quoteIdx]}"
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["MIXED", "VR", "DM", "QR", "SJT"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => switchSubtest(code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                subtest === code
                  ? "bg-sky-600 border-sky-600 text-white"
                  : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {code}
            </button>
          ))}
          <button
            type="button"
            onClick={generateFreshAIQuestion}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Fresh AI Question
          </button>
        </div>
      </div>

      {genError && (
        <div className="px-4 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
          {genError}
        </div>
      )}

      {/* Side-by-side Live Question + Embedded Gemini AI Tutor */}
      <div className="grid xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Question {idx + 1} of {queue.length} · Target {activeQ.targetSeconds}s
            </span>
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
            >
              <Calculator className="w-3.5 h-3.5" />
              TI-108 Calc (Alt+C)
            </button>
          </div>

          <QuestionStimulusView question={activeQ} />

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {activeQ.prompt}
            </p>

            {activeQ.kind === "dm-syllogism" && activeQ.statements ? (
              <div className="space-y-3">
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-[1fr_60px_60px] bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>Conclusion Statement</span>
                    <span className="text-center">Yes</span>
                    <span className="text-center">No</span>
                  </div>
                  {activeQ.statements.map((st, sIdx) => {
                    const picked = syllogismChoices[sIdx] ?? null;
                    const rowCorrect = submitted && picked === st.answer;
                    return (
                      <div
                        key={sIdx}
                        className="grid grid-cols-[1fr_60px_60px] items-center px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 text-xs gap-2"
                      >
                        <span className="text-slate-800 dark:text-slate-200">
                          {st.text}
                          {submitted && (
                            <span
                              className={`ml-2 font-mono font-bold ${
                                rowCorrect ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              (Ans: {st.answer})
                            </span>
                          )}
                        </span>
                        {(["Yes", "No"] as const).map((val) => (
                          <button
                            key={val}
                            type="button"
                            disabled={submitted}
                            onClick={() => {
                              const next = Array(activeQ.statements!.length)
                                .fill(null)
                                .map((_, i) => syllogismChoices[i] ?? null);
                              next[sIdx] = val;
                              setSyllogismChoices(next);
                            }}
                            className={`mx-auto w-11 py-1 rounded border text-xs font-semibold ${
                              picked === val
                                ? "bg-sky-600 border-sky-600 text-white"
                                : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
                {!submitted && (
                  <button
                    type="button"
                    onClick={handleCheckSyllogism}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                  >
                    Check 5 Statements
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {activeQ.options?.map((opt, oIdx) => {
                  const isPicked = selectedOpt === oIdx;
                  const isAns = activeQ.correctIndex === oIdx;
                  let style =
                    "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60";
                  if (submitted) {
                    if (isAns) {
                      style =
                        "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium";
                    } else if (isPicked && !isAns) {
                      style =
                        "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200";
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => handleSelectMcq(oIdx)}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start gap-3 ${style}`}
                    >
                      <span className="font-mono text-xs font-bold opacity-60 mt-0.5">
                        {oIdx + 1}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Instant Feedback Card */}
          {submitted && (
            <div
              className={`p-4 rounded-xl border space-y-2 ${
                isCorrect
                  ? "border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30"
                  : "border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-800 dark:text-emerald-300">
                        Spot on! ({marksLabel})
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span className="text-rose-800 dark:text-rose-300">
                        Trap caught early ({marksLabel})
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                >
                  Next Question
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {activeQ.explanation}
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                <strong>UCAT Trap:</strong> {activeQ.trapNote}
              </p>
            </div>
          )}
        </div>

        {/* Live Embedded Gemini AI Tutor */}
        <div className="xl:col-span-5">
          <AITutorPanel userUid={userUid} activeQuestion={activeQ} embedded />
        </div>
      </div>
    </div>
  );
};
