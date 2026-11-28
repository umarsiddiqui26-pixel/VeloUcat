import React, { useState } from "react";
import {
  Play,
  Target,
  Sparkles,
  Car,
  Smartphone,
  Calculator,
  BookOpen,
  Copy,
  Check,
  ArrowUpRight,
} from "lucide-react";
import { AppSection, UserStatsState } from "../types/ucat";

interface DashboardViewProps {
  stats: UserStatsState;
  displayName: string;
  isSignedIn: boolean;
  onNavigate: (section: AppSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  displayName,
  isSignedIn,
  onNavigate,
}) => {
  const [copiedCard, setCopiedCard] = useState(false);

  const cognitiveTotal =
    (stats.bestVR || 0) + (stats.bestDM || 0) + (stats.bestQR || 0);

  const shareSummary = `VeloUCAT Studio Progress (${displayName}): VR ${
    stats.bestVR || "—"
  } | DM ${stats.bestDM || "—"} | QR ${stats.bestQR || "—"} | Total ${
    cognitiveTotal > 0 ? `${cognitiveTotal}/2700` : "In Progress"
  } | SJT Band ${stats.bestSJTBand} | Car High Score ${stats.carHighScore}`;

  const copyCard = async () => {
    try {
      await navigator.clipboard.writeText(shareSummary);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const modes: Array<{
    id: AppSection;
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: "exam",
      title: "2-Hour Exam Simulator",
      desc: "Official 4-section Pearson VUE split-screen mock (VR, DM, QR, SJT) + Express 28m preset.",
      icon: <Play className="w-5 h-5" />,
      accent: "text-sky-600 dark:text-sky-400",
    },
    {
      id: "drill",
      title: "Focused Subtest Drill",
      desc: "End-graded timed sets with millisecond Triage Autopsy & >55s Time-Sink detection.",
      icon: <Target className="w-5 h-5" />,
      accent: "text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "live-practice",
      title: "Live Practice + AI Tutor",
      desc: "Instant feedback, animated study owl mascot, fresh AI questions, and side-by-side Gemini Tutor.",
      icon: <Sparkles className="w-5 h-5" />,
      accent: "text-indigo-600 dark:text-indigo-400",
    },
    {
      id: "car-game",
      title: "VeloDrive 3D Car Game",
      desc: "Drive a 3D highway & clear UCAT checkpoint gates for Nitro Boost and combo streaks.",
      icon: <Car className="w-5 h-5" />,
      accent: "text-amber-600 dark:text-amber-400",
    },
    {
      id: "reel",
      title: "Swipe Reel Feed",
      desc: "Mobile-first vertical scroll-snap feed for rapid-fire VR, DM, QR & SJT bursts.",
      icon: <Smartphone className="w-5 h-5" />,
      accent: "text-rose-600 dark:text-rose-400",
    },
    {
      id: "calc-gym",
      title: "60s Calculator Gym",
      desc: "Arcade TI-108 speed drill for percentages, M+/M-/MRC sums, and currency math.",
      icon: <Calculator className="w-5 h-5" />,
      accent: "text-cyan-600 dark:text-cyan-400",
    },
    {
      id: "tutor",
      title: "Gemini AI Tutor Hub",
      desc: "Topic-saved threads, free SVG visual diagrams, voice input, TTS & Live voice coaching.",
      icon: <Sparkles className="w-5 h-5" />,
      accent: "text-violet-600 dark:text-violet-400",
    },
    {
      id: "playbook",
      title: "Playbook & Official UCAT",
      desc: "Pearson shortcuts, AKU 2027 strategy, Maps Test Center locator & official ucat.ac.uk link.",
      icon: <BookOpen className="w-5 h-5" />,
      accent: "text-slate-700 dark:text-slate-300",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner Card */}
      <section className="grid lg:grid-cols-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-widest text-sky-600 dark:text-sky-400 font-semibold">
              Post-2025 UCAT & AKU 2027 Prep Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Train all 4 post-2025 subtests (VR, DM, QR, SJT) inside an authentic Pearson VUE split-screen, switch into 3D VeloDrive or Reel swipe bursts, and dissect every trap with Gemini visual diagrams.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("exam")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4" />
              Launch Exam Simulator
            </button>
            <button
              type="button"
              onClick={() => onNavigate("live-practice")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors"
            >
              Live Practice + Tutor
            </button>
            <button
              type="button"
              onClick={copyCard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copiedCard ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied Score Card
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Share Score Card
                </>
              )}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[210px] relative bg-slate-100 dark:bg-slate-950">
          <img
            src="/src/assets/images/hero_ucat_studio_1795889450628.jpg"
            alt="Medical study workspace desk"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* 4-Subtest Mastery Metrics (Zero pills, tabular-nums) */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Verbal Reasoning", val: stats.bestVR ? `${stats.bestVR}` : "—", sub: "/ 900 best" },
          { label: "Decision Making", val: stats.bestDM ? `${stats.bestDM}` : "—", sub: "/ 900 best" },
          { label: "Quantitative Reasoning", val: stats.bestQR ? `${stats.bestQR}` : "—", sub: "/ 900 best" },
          { label: "Situational Judgement", val: `Band ${stats.bestSJTBand}`, sub: "Target Band 1" },
          {
            label: "Arcade & Drills",
            val: `${stats.totalDrills}`,
            sub: `Car ${stats.carHighScore} · Gym ${stats.gymHighScore}`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {kpi.val}
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
              {kpi.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Training Modes Launcher Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Training & Game Modes
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isSignedIn
              ? "Cloud-synced to your Google account"
              : "Saving locally on this device · Sign in with Google to sync"}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onNavigate(m.id)}
              className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 dark:hover:border-sky-500 rounded-xl p-5 shadow-sm transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className={m.accent}>{m.icon}</div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {m.title}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {m.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Session History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Recent Practice Log
        </h3>
        {stats.history.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Complete your first Drill, Exam Simulator, Car Game run, or Calc Gym sprint to build your diagnostic history.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {stats.history.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="font-medium text-slate-800 dark:text-slate-200">
                  {item.mode.toUpperCase()} · {item.subtest}
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span>{item.scoreLabel}</span>
                  <span>{item.accuracyPct}% acc</span>
                  <span>{item.avgTimeSec}s/Q</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
