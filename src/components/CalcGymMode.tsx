import React, { useEffect, useState } from "react";
import { Play, RotateCcw, Trophy, Zap, Clock } from "lucide-react";
import { CalculatorModal } from "./CalculatorModal";

interface GymPrompt {
  prompt: string;
  answer: number;
  hint: string;
}

function makeGymPrompt(): GymPrompt {
  const kind = Math.floor(Math.random() * 4);
  if (kind === 0) {
    const base = 180 + Math.floor(Math.random() * 620);
    const pct = [12.5, 15, 17.5, 22, 28][Math.floor(Math.random() * 5)];
    return {
      prompt: `Calculate ${pct}% of ${base}`,
      answer: Number(((base * pct) / 100).toFixed(2)),
      hint: `Type ${base} × ${pct} ÷ 100`,
    };
  }
  if (kind === 1) {
    const orig = 420 + Math.floor(Math.random() * 480);
    const pct = [12, 18, 24, 35][Math.floor(Math.random() * 4)];
    const fin = Math.round(orig * (1 + pct / 100));
    return {
      prompt: `Value rose from ${orig} to ${fin}. Find the % increase (to 1 d.p.).`,
      answer: Number((((fin - orig) / orig) * 100).toFixed(1)),
      hint: `(${fin} - ${orig}) ÷ ${orig} × 100`,
    };
  }
  if (kind === 2) {
    const a = 35 + Math.floor(Math.random() * 60);
    const b = 12 + Math.floor(Math.random() * 18);
    const c = 25 + Math.floor(Math.random() * 55);
    const d = 11 + Math.floor(Math.random() * 15);
    return {
      prompt: `Memory drill (use M+): (${a} × ${b}) + (${c} × ${d})`,
      answer: a * b + c * d,
      hint: `${a}×${b} -> M+, then ${c}×${d} -> M+, then MRC`,
    };
  }
  const gbp = 150 + Math.floor(Math.random() * 450);
  const rate = 352.4;
  return {
    prompt: `Convert £${gbp} to PKR at £1 = PKR ${rate} (nearest whole PKR).`,
    answer: Math.round(gbp * rate),
    hint: `${gbp} × ${rate}`,
  };
}

function getRankLabel(score: number): string {
  if (score >= 1800) return "Diamond Surgeon";
  if (score >= 1200) return "Gold";
  if (score >= 700) return "Silver";
  return "Bronze";
}

interface CalcGymModeProps {
  highScore: number;
  onHighScoreUpdate: (val: number) => void;
}

export const CalcGymMode: React.FC<CalcGymModeProps> = ({
  highScore,
  onHighScoreUpdate,
}) => {
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [solved, setSolved] = useState(0);
  const [current, setCurrent] = useState<GymPrompt>(() => makeGymPrompt());
  const [calcDisplay, setCalcDisplay] = useState("0");
  const [userInput, setUserInput] = useState("");
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (finished) {
      onHighScoreUpdate(score);
    }
  }, [finished, score]);

  const startGym = () => {
    setScore(0);
    setCombo(0);
    setSolved(0);
    setSecondsLeft(60);
    setFinished(false);
    setUserInput("");
    setFlash(null);
    setCurrent(makeGymPrompt());
    setRunning(true);
  };

  const checkAnswer = (rawVal: string) => {
    if (!running) return;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) return;

    const tol = Math.max(0.15, Math.abs(current.answer) * 0.005);
    if (Math.abs(num - current.answer) <= tol) {
      const nextCombo = combo + 1;
      const pts = 120 + nextCombo * 30;
      setScore((s) => s + pts);
      setCombo(nextCombo);
      setSolved((n) => n + 1);
      setFlash("ok");
      setUserInput("");
      setCurrent(makeGymPrompt());
    } else {
      setCombo(0);
      setFlash("bad");
    }
    setTimeout(() => setFlash(null), 500);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            60-Second TI-108 Calculator Speed Gym
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Build numpad speed with M+, M-, and MRC before your Quantitative Reasoning section.
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono tabular-nums text-sm">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
            <Clock className="w-4 h-4 text-sky-600" />
            {secondsLeft}s
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            Score: {score}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Trophy className="w-4 h-4" />
            Best: {Math.max(highScore, score)}
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          {!running && !finished && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Drill Rules
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Use the embedded Pearson TI-108 calculator (keyboard numpad supported!) and click{" "}
                <strong>Pull Calc Result</strong> or type the answer directly. Consecutive
                hits build your combo multiplier!
              </p>
              <button
                type="button"
                onClick={startGym}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
              >
                <Play className="w-4 h-4" />
                Start 60s Speed Drill
              </button>
            </div>
          )}

          {running && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                  <Zap className="w-3.5 h-3.5" />
                  Combo x{combo} · Solved {solved}
                </span>
                <span>Shortcut: {current.hint}</span>
              </div>

              <div
                className={`p-5 rounded-xl border transition-colors ${
                  flash === "ok"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                    : flash === "bad"
                    ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                }`}
              >
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {current.prompt}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  checkAnswer(userInput);
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="number"
                  step="any"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Enter result..."
                  className="flex-1 min-w-[160px] px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    setUserInput(calcDisplay);
                    checkAnswer(calcDisplay);
                  }}
                  className="px-4 py-2.5 rounded-lg border border-sky-600 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-50 dark:hover:bg-sky-950/40"
                >
                  Submit Calc ({calcDisplay})
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                >
                  Check
                </button>
              </form>
            </div>
          )}

          {finished && (
            <div className="space-y-4">
              <div className="text-xs font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400 font-semibold">
                60 Seconds Complete
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                Rank: {getRankLabel(score)}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                You solved <strong className="font-mono">{solved}</strong> QR drills for{" "}
                <strong className="font-mono">{score}</strong> points!
              </p>
              <button
                type="button"
                onClick={startGym}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Run Another 60s
              </button>
            </div>
          )}
        </div>

        <div className="md:col-span-5 flex justify-center">
          <CalculatorModal
            open
            embedded
            onClose={() => {}}
            onResultChange={(val) => setCalcDisplay(val)}
          />
        </div>
      </div>
    </div>
  );
};
