import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Flag,
  Calculator,
  StickyNote,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Clock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  Play,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { QuestionAttempt, SubtestCode, UCATQuestion } from "../types/ucat";
import {
  buildQuestionBatch,
  evaluateQuestionAttempt,
  mapToSJTBand,
  mapToScaledScore,
  OFFICIAL_SUBTEST_TIMINGS,
} from "../data/questionEngine";
import { QuestionStimulusView } from "./QuestionStimulusView";

interface ExamSimulatorProps {
  mode: "exam" | "drill";
  onOpenCalculator: () => void;
  onOpenScratchpad: () => void;
  onAskTutor: (question: UCATQuestion) => void;
  onSessionComplete: (summary: {
    mode: "exam" | "drill";
    subtest: SubtestCode | "MIXED" | "FULL";
    correctCount: number;
    totalQuestions: number;
    scaledScore?: number;
    band?: number;
    avgTimeSec: number;
    vrScaled?: number;
    dmScaled?: number;
    qrScaled?: number;
    sjtBand?: number;
    summaryText: string;
  }) => void;
}

interface SectionBlock {
  code: SubtestCode;
  title: string;
  durationSec: number;
  questions: UCATQuestion[];
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export const ExamSimulator: React.FC<ExamSimulatorProps> = ({
  mode,
  onOpenCalculator,
  onOpenScratchpad,
  onAskTutor,
  onSessionComplete,
}) => {
  // Setup phase state
  const [stage, setStage] = useState<"setup" | "interstitial" | "active" | "review" | "results">(
    "setup"
  );
  const [examPreset, setExamPreset] = useState<"official" | "express">("official");
  const [drillSubtest, setDrillSubtest] = useState<SubtestCode | "MIXED">("DM");
  const [drillCount, setDrillCount] = useState<number>(8);

  // Active session blocks
  const [sections, setSections] = useState<SectionBlock[]>([]);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [sectionSecondsLeft, setSectionSecondsLeft] = useState(0);
  const [elapsedDrillSec, setElapsedDrillSec] = useState(0);

  // Per-question user responses & millisecond timing
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [syllogismAnswers, setSyllogismAnswers] = useState<
    Record<string, ("Yes" | "No" | null)[]>
  >({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [timeSpentMsMap, setTimeSpentMsMap] = useState<Record<string, number>>({});
  const questionEnterTsRef = useRef<number>(Date.now());

  // Final evaluated attempts
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [autopsyFilter, setAutopsyFilter] = useState<"all" | "missed" | "timesink" | "flagged">(
    "all"
  );
  const [copiedCard, setCopiedCard] = useState(false);

  const currentSection = sections[sectionIdx] || null;
  const currentQuestion = currentSection?.questions[qIdx] || null;
  const allQuestionsFlat = useMemo(
    () => sections.flatMap((s) => s.questions),
    [sections]
  );

  // Flush elapsed time on current question whenever navigating away
  const recordElapsedForCurrent = () => {
    if (!currentQuestion) return;
    const now = Date.now();
    const delta = Math.max(0, now - questionEnterTsRef.current);
    questionEnterTsRef.current = now;
    setTimeSpentMsMap((prev) => ({
      ...prev,
      [currentQuestion.id]: (prev[currentQuestion.id] || 0) + delta,
    }));
  };

  // Start Exam or Drill
  const startSession = () => {
    setMcqAnswers({});
    setSyllogismAnswers({});
    setFlaggedMap({});
    setTimeSpentMsMap({});
    setAttempts([]);
    setCopiedCard(false);

    if (mode === "exam") {
      const isOfficial = examPreset === "official";
      const counts = isOfficial
        ? { VR: 16, DM: 12, QR: 12, SJT: 16 }
        : { VR: 4, DM: 4, QR: 4, SJT: 4 };
      const durations = isOfficial
        ? { VR: 22 * 60, DM: 37 * 60, QR: 26 * 60, SJT: 26 * 60 }
        : { VR: 6 * 60, DM: 8 * 60, QR: 7 * 60, SJT: 7 * 60 };

      const built: SectionBlock[] = (["VR", "DM", "QR", "SJT"] as SubtestCode[]).map((code) => ({
        code,
        title: OFFICIAL_SUBTEST_TIMINGS[code].name,
        durationSec: durations[code],
        questions: buildQuestionBatch(code, counts[code]),
      }));
      setSections(built);
      setSectionIdx(0);
      setQIdx(0);
      setSectionSecondsLeft(built[0].durationSec);
      setStage("interstitial");
    } else {
      const qs = buildQuestionBatch(drillSubtest, drillCount);
      const block: SectionBlock = {
        code: drillSubtest === "MIXED" ? "VR" : drillSubtest,
        title:
          drillSubtest === "MIXED"
            ? "Mixed UCAT Drill"
            : OFFICIAL_SUBTEST_TIMINGS[drillSubtest].name,
        durationSec: 0,
        questions: qs,
      };
      setSections([block]);
      setSectionIdx(0);
      setQIdx(0);
      setElapsedDrillSec(0);
      questionEnterTsRef.current = Date.now();
      setStage("active");
    }
  };

  const finishAndGrade = () => {
    recordElapsedForCurrent();
    const now = Date.now();
    const extraMs = currentQuestion ? Math.max(0, now - questionEnterTsRef.current) : 0;

    const evaluated: QuestionAttempt[] = allQuestionsFlat.map((q) => {
      const ms = (timeSpentMsMap[q.id] || 0) + (q.id === currentQuestion?.id ? extraMs : 0);
      const sec = Math.max(1, Math.round(ms / 1000));
      return evaluateQuestionAttempt(
        q,
        mcqAnswers[q.id],
        syllogismAnswers[q.id],
        sec,
        Boolean(flaggedMap[q.id])
      );
    });

    setAttempts(evaluated);
    setStage("results");

    // Aggregate per subtest
    const bySub = (code: SubtestCode) => evaluated.filter((a) => a.subtest === code);
    const ratio = (arr: QuestionAttempt[]) => {
      if (arr.length === 0) return undefined;
      const earned = arr.reduce((sum, a) => sum + a.marksEarned, 0);
      const max = arr.reduce((sum, a) => sum + a.maxMarks, 0);
      return max > 0 ? earned / max : 0;
    };

    const vrR = ratio(bySub("VR"));
    const dmR = ratio(bySub("DM"));
    const qrR = ratio(bySub("QR"));
    const sjtR = ratio(bySub("SJT"));

    const vrScaled = vrR !== undefined ? mapToScaledScore(vrR) : undefined;
    const dmScaled = dmR !== undefined ? mapToScaledScore(dmR) : undefined;
    const qrScaled = qrR !== undefined ? mapToScaledScore(qrR) : undefined;
    const sjtBand = sjtR !== undefined ? mapToSJTBand(sjtR) : undefined;

    const totalCorrect = evaluated.filter((a) => a.isCorrect).length;
    const avgTimeSec = Math.round(
      evaluated.reduce((sum, a) => sum + a.timeSpentSec, 0) / Math.max(1, evaluated.length)
    );

    const cognitiveScores = [vrScaled, dmScaled, qrScaled].filter(
      (x): x is number => typeof x === "number"
    );
    const totalCognitive =
      cognitiveScores.length === 3
        ? cognitiveScores[0] + cognitiveScores[1] + cognitiveScores[2]
        : cognitiveScores[0];

    const subtestLabel: SubtestCode | "MIXED" | "FULL" =
      mode === "exam" ? "FULL" : drillSubtest;

    onSessionComplete({
      mode,
      subtest: subtestLabel,
      correctCount: totalCorrect,
      totalQuestions: evaluated.length,
      scaledScore: totalCognitive,
      band: sjtBand,
      avgTimeSec,
      vrScaled,
      dmScaled,
      qrScaled,
      sjtBand,
      summaryText:
        mode === "exam"
          ? `Mock total ${totalCognitive || 0}/2700 · SJT Band ${sjtBand || 4}`
          : `${subtestLabel} ${totalCorrect}/${evaluated.length} (${avgTimeSec}s/Q)`,
    });
  };

  const advanceSectionOrFinish = () => {
    recordElapsedForCurrent();
    if (sectionIdx + 1 < sections.length) {
      const nextIdx = sectionIdx + 1;
      setSectionIdx(nextIdx);
      setQIdx(0);
      setSectionSecondsLeft(sections[nextIdx].durationSec);
      setStage("interstitial");
    } else {
      finishAndGrade();
    }
  };

  // Timer tick
  useEffect(() => {
    if (stage !== "active" && stage !== "review") return;
    const id = setInterval(() => {
      if (mode === "exam") {
        setSectionSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(id);
            advanceSectionOrFinish();
            return 0;
          }
          return prev - 1;
        });
      } else {
        setElapsedDrillSec((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [stage, mode, sectionIdx, sections.length]);

  // Reset enter timestamp whenever qIdx or stage changes
  useEffect(() => {
    if (stage === "active") {
      questionEnterTsRef.current = Date.now();
    }
  }, [qIdx, sectionIdx, stage]);

  // Pearson VUE keyboard shortcuts: Alt+N, Alt+P, Alt+F, Alt+C, Alt+V, and 1-4 options
  useEffect(() => {
    if (stage !== "active" || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.altKey) {
        const k = e.key.toLowerCase();
        if (k === "n") {
          e.preventDefault();
          goNext();
        } else if (k === "p") {
          e.preventDefault();
          goPrev();
        } else if (k === "f") {
          e.preventDefault();
          toggleFlag();
        } else if (k === "c") {
          e.preventDefault();
          onOpenCalculator();
        } else if (k === "v") {
          e.preventDefault();
          onOpenScratchpad();
        }
        return;
      }

      if (
        currentQuestion.options &&
        ["1", "2", "3", "4"].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          setMcqAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const goNext = () => {
    if (!currentSection) return;
    recordElapsedForCurrent();
    if (qIdx + 1 < currentSection.questions.length) {
      setQIdx(qIdx + 1);
    } else if (mode === "exam") {
      setStage("review");
    }
  };

  const goPrev = () => {
    if (!currentSection) return;
    recordElapsedForCurrent();
    if (qIdx > 0) setQIdx(qIdx - 1);
  };

  const toggleFlag = () => {
    if (!currentQuestion) return;
    setFlaggedMap((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const setSyllogismChoice = (qId: string, stIdx: number, val: "Yes" | "No") => {
    setSyllogismAnswers((prev) => {
      const q = allQuestionsFlat.find((item) => item.id === qId);
      const len = q?.statements?.length || 5;
      const arr = prev[qId] ? [...prev[qId]] : Array(len).fill(null);
      arr[stIdx] = val;
      return { ...prev, [qId]: arr };
    });
  };

  // ==================== SETUP SCREEN ====================
  if (stage === "setup") {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {mode === "exam"
                  ? "Pearson VUE Exam Simulator (Post-2025)"
                  : "Focused Subtest Drill (Graded at End)"}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {mode === "exam"
                  ? "Strict 4-section sequence (VR → DM → QR → SJT), zero mid-test answers, Alt+N/P/F/C/V shortcuts, and Triage Autopsy."
                  : "Choose a post-2025 subtest and question count. Zero hints until submission so your triage stays realistic."}
              </p>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              NO ABSTRACT REASONING · 4 SECTIONS ONLY
            </div>
          </div>

          {mode === "exam" ? (
            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <button
                type="button"
                onClick={() => setExamPreset("official")}
                className={`text-left p-4 rounded-xl border transition-all ${
                  examPreset === "official"
                    ? "border-sky-600 bg-sky-50/70 dark:bg-sky-950/40"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Official Timing Simulation (111 min)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  VR 22m · DM 37m · QR 26m · SJT 26m. Tests full cognitive stamina across 56 high-yield items.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setExamPreset("express")}
                className={`text-left p-4 rounded-xl border transition-all ${
                  examPreset === "express"
                    ? "border-sky-600 bg-sky-50/70 dark:bg-sky-950/40"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Express 4-Section Mock (28 min)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  VR 6m · DM 8m · QR 7m · SJT 7m. Ideal evening full-cycle diagnostic with complete 300–900 scoring.
                </p>
              </button>
            </div>
          ) : (
            <div className="space-y-5 mb-6">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Select Subtest
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(["VR", "DM", "QR", "SJT", "MIXED"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setDrillSubtest(code)}
                      className={`px-3 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
                        drillSubtest === code
                          ? "border-sky-600 bg-sky-600 text-white"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Question Count
                </label>
                <div className="flex flex-wrap gap-2">
                  {[5, 8, 12, 16].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setDrillCount(n)}
                      className={`px-4 py-2 rounded-lg border text-sm font-mono font-semibold transition-colors ${
                        drillCount === n
                          ? "border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {n} Qs
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Shortcuts: Alt+N Next · Alt+P Prev · Alt+F Flag · Alt+C Calc · Alt+V Scratchpad · 1–4 Choose
            </div>
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4" />
              {mode === "exam" ? "Launch Pearson Simulator" : "Start Timed Drill"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== INTERSTITIAL (BETWEEN EXAM SECTIONS) ====================
  if (stage === "interstitial" && currentSection) {
    const info = OFFICIAL_SUBTEST_TIMINGS[currentSection.code];
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 shadow-sm text-center space-y-5">
        <div className="text-xs font-mono uppercase tracking-widest text-sky-600 dark:text-sky-400 font-semibold">
          Section {sectionIdx + 1} of {sections.length}
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {currentSection.title} ({currentSection.code})
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg mx-auto">
          {currentSection.questions.length} questions ·{" "}
          {Math.round(currentSection.durationSec / 60)} minutes allotted · Target{" "}
          {info.targetPerQ}s per question. Remember: zero negative marking—flag hard
          items (`Alt+F`) and secure easy marks first.
        </p>
        <button
          type="button"
          onClick={() => {
            questionEnterTsRef.current = Date.now();
            setStage("active");
          }}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
        >
          Begin {currentSection.code} Section
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // ==================== REVIEW GRID ====================
  if (stage === "review" && currentSection) {
    const answeredCount = currentSection.questions.filter((q) => {
      if (q.kind === "dm-syllogism") {
        return Boolean(syllogismAnswers[q.id]?.some((v) => v !== null));
      }
      return mcqAnswers[q.id] !== undefined;
    }).length;

    return (
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 bg-sky-700 text-white flex items-center justify-between">
          <div className="text-sm font-semibold">
            {currentSection.title} — Section Review Grid
          </div>
          <div className="text-sm font-mono tabular-nums">
            {mode === "exam"
              ? `Time Left: ${formatMMSS(sectionSecondsLeft)}`
              : `Elapsed: ${formatMMSS(elapsedDrillSec)}`}
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Answered: <strong className="font-mono">{answeredCount}</strong> /{" "}
              <strong className="font-mono">{currentSection.questions.length}</strong>
            </span>
            <span>Click any tile to jump back before locking this section.</span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
            {currentSection.questions.map((q, idx) => {
              const isAnswered =
                q.kind === "dm-syllogism"
                  ? Boolean(syllogismAnswers[q.id]?.every((v) => v === "Yes" || v === "No"))
                  : mcqAnswers[q.id] !== undefined;
              const isFlagged = Boolean(flaggedMap[q.id]);

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setQIdx(idx);
                    setStage("active");
                  }}
                  className={`p-3 rounded-lg border text-center font-mono text-xs transition-colors ${
                    isFlagged
                      ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                      : isAnswered
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="font-bold">Q{idx + 1}</div>
                  <div className="text-[10px] mt-0.5">
                    {isFlagged ? "Flagged" : isAnswered ? "Done" : "Blank"}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStage("active")}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Return to Questions
            </button>
            <button
              type="button"
              onClick={() => (mode === "exam" ? advanceSectionOrFinish() : finishAndGrade())}
              className="px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
            >
              {mode === "exam" && sectionIdx + 1 < sections.length
                ? `Lock ${currentSection.code} & Next Section`
                : "Submit & Grade"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RESULTS & AUTOPSY ====================
  if (stage === "results") {
    const bySub = (c: SubtestCode) => attempts.filter((a) => a.subtest === c);
    const scoreFor = (c: SubtestCode) => {
      const list = bySub(c);
      if (list.length === 0) return null;
      const earned = list.reduce((s, a) => s + a.marksEarned, 0);
      const max = list.reduce((s, a) => s + a.maxMarks, 0);
      const ratio = max > 0 ? earned / max : 0;
      return c === "SJT" ? mapToSJTBand(ratio) : mapToScaledScore(ratio);
    };

    const vrScore = scoreFor("VR");
    const dmScore = scoreFor("DM");
    const qrScore = scoreFor("QR");
    const sjtBand = scoreFor("SJT");
    const totalCorrect = attempts.filter((a) => a.isCorrect).length;
    const totalMaxMarks = attempts.reduce((s, a) => s + a.maxMarks, 0);
    const totalEarnedMarks = attempts.reduce((s, a) => s + a.marksEarned, 0);
    const timeSinks = attempts.filter((a) => a.timeSpentSec > 55);

    const shareCardText = [
      `VeloUCAT ${mode === "exam" ? "Mock Report" : "Drill Report"}`,
      vrScore ? `VR: ${vrScore}/900` : "",
      dmScore ? `DM: ${dmScore}/900` : "",
      qrScore ? `QR: ${qrScore}/900` : "",
      sjtBand ? `SJT: Band ${sjtBand}` : "",
      vrScore && dmScore && qrScore
        ? `Total Cognitive: ${vrScore + dmScore + qrScore}/2700`
        : `Marks: ${totalEarnedMarks}/${totalMaxMarks}`,
      `Time-Sinks (>55s): ${timeSinks.length}`,
    ]
      .filter(Boolean)
      .join(" | ");

    const copyReport = async () => {
      try {
        await navigator.clipboard.writeText(shareCardText);
        setCopiedCard(true);
        setTimeout(() => setCopiedCard(false), 2200);
      } catch {
        // ignore clipboard error
      }
    };

    const filteredRows = allQuestionsFlat
      .map((q, idx) => ({ q, attempt: attempts[idx], idx }))
      .filter(({ attempt }) => {
        if (!attempt) return false;
        if (autopsyFilter === "missed") return !attempt.isCorrect;
        if (autopsyFilter === "timesink") return attempt.timeSpentSec > 55;
        if (autopsyFilter === "flagged") return attempt.flagged;
        return true;
      });

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Performance & Triage Autopsy
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {totalCorrect} / {attempts.length} fully correct · {totalEarnedMarks} /{" "}
                {totalMaxMarks} raw UCAT marks · {timeSinks.length} time-sinks (&gt;55s)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copiedCard ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    Copied Card
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Score Card
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setStage("setup")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                New Session
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">VR Scaled</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {vrScore ?? "—"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">DM Scaled</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {dmScore ?? "—"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">QR Scaled</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {qrScore ?? "—"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">SJT Band</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-1">
                {sjtBand ? `Band ${sjtBand}` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Autopsy List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Question-by-Question Autopsy
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${attempts.length})` },
                  { id: "missed", label: `Missed (${attempts.filter((a) => !a.isCorrect).length})` },
                  { id: "timesink", label: `Time-Sinks >55s (${timeSinks.length})` },
                  { id: "flagged", label: `Flagged (${attempts.filter((a) => a.flagged).length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAutopsyFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    autopsyFilter === tab.id
                      ? "bg-sky-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredRows.map(({ q, attempt, idx }) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {attempt.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200">
                      Q{idx + 1} · {q.subtest} · {attempt.marksEarned}/{attempt.maxMarks} marks ·{" "}
                      {attempt.timeSpentSec}s
                    </span>
                    {attempt.timeSpentSec > 55 && (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                        TIME-SINK
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onAskTutor(q)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Ask AI Tutor
                  </button>
                </div>

                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {q.prompt}
                </p>

                {q.options && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Your choice:{" "}
                    <strong>
                      {attempt.selectedOption !== undefined
                        ? q.options[attempt.selectedOption]
                        : "Blank"}
                    </strong>{" "}
                    · Correct:{" "}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {q.options[q.correctIndex ?? 0]}
                    </strong>
                  </p>
                )}

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Explanation:</strong> {q.explanation}
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  <strong>Trap Note:</strong> {q.trapNote}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE PEARSON VUE SPLIT-SCREEN ====================
  if (!currentSection || !currentQuestion) return null;

  return (
    <div className="max-w-6xl mx-auto border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
      {/* Authentic Pearson VUE Top Header */}
      <div className="px-4 py-2.5 bg-sky-700 dark:bg-sky-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
          <span>{currentSection.title}</span>
          <span className="opacity-75">|</span>
          <span className="font-mono tabular-nums">
            Question {qIdx + 1} of {currentSection.questions.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-mono tabular-nums font-semibold">
            <Clock className="w-4 h-4" />
            {mode === "exam"
              ? formatMMSS(sectionSecondsLeft)
              : formatMMSS(elapsedDrillSec)}
          </div>
          <button
            type="button"
            onClick={toggleFlag}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              flaggedMap[currentQuestion.id]
                ? "bg-amber-400 text-slate-950"
                : "bg-white/15 hover:bg-white/25 text-white"
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            {flaggedMap[currentQuestion.id] ? "Flagged" : "Flag (Alt+F)"}
          </button>
          <button
            type="button"
            onClick={onOpenCalculator}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-xs font-medium"
          >
            <Calculator className="w-3.5 h-3.5" />
            Calc (Alt+C)
          </button>
          <button
            type="button"
            onClick={onOpenScratchpad}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-xs font-medium"
          >
            <StickyNote className="w-3.5 h-3.5" />
            Notes (Alt+V)
          </button>
        </div>
      </div>

      {/* Split-Screen Stimulus + Question Area */}
      <div className="grid lg:grid-cols-2 min-h-[470px] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-6 overflow-y-auto max-h-[540px] bg-slate-50/40 dark:bg-slate-950/40">
          <QuestionStimulusView question={currentQuestion} />
        </div>

        <div className="p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              {currentQuestion.prompt}
            </p>

            {/* DM 5-Statement Yes/No Syllogism Grid */}
            {currentQuestion.kind === "dm-syllogism" && currentQuestion.statements ? (
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <div className="grid grid-cols-[1fr_64px_64px] bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>Conclusion Statement</span>
                  <span className="text-center">Yes</span>
                  <span className="text-center">No</span>
                </div>
                {currentQuestion.statements.map((st, sIdx) => {
                  const chosen = syllogismAnswers[currentQuestion.id]?.[sIdx] ?? null;
                  return (
                    <div
                      key={sIdx}
                      className="grid grid-cols-[1fr_64px_64px] items-center px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 gap-2"
                    >
                      <span>{st.text}</span>
                      {(["Yes", "No"] as const).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            setSyllogismChoice(currentQuestion.id, sIdx, val)
                          }
                          className={`mx-auto w-12 py-1 rounded border text-xs font-semibold transition-colors ${
                            chosen === val
                              ? "border-sky-600 bg-sky-600 text-white"
                              : "border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Standard 3- or 4-Option MCQ */
              <div className="space-y-2.5">
                {currentQuestion.options?.map((opt, idx) => {
                  const selected = mcqAnswers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setMcqAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                      }
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start gap-3 ${
                        selected
                          ? "border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100 font-medium"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <span className="font-mono text-xs font-bold text-slate-400 mt-0.5">
                        {idx + 1}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="px-4 py-3 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={qIdx === 0}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous (Alt+P)
          </button>
          <button
            type="button"
            onClick={() => {
              recordElapsedForCurrent();
              setStage("review");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <LayoutGrid className="w-4 h-4" />
            Review Grid
          </button>
        </div>

        <div className="flex items-center gap-2">
          {qIdx + 1 < currentSection.questions.length ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
            >
              Next (Alt+N)
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                mode === "exam" ? setStage("review") : finishAndGrade()
              }
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              {mode === "exam" ? "Review & Lock Section" : "Finish & Grade Drill"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
