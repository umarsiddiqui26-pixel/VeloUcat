import React, { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  Sun,
  Moon,
  Calculator,
  StickyNote,
  Music,
  Bell,
  LogIn,
  LogOut,
  X,
} from "lucide-react";
import {
  AppSection,
  PrayerTimes,
  SubtestCode,
  UCATQuestion,
  UserStatsState,
} from "./types/ucat";
import {
  auth,
  ensureUserProfile,
  fetchDrillSessions,
  formatAuthError,
  loadPrivateSettings,
  loadUserProfile,
  saveDrillSession,
  savePrivateSettings,
  signInWithGoogle,
  signOutUser,
  testConnection,
  updateUserStats,
} from "./lib/firebase";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { CalculatorModal } from "./components/CalculatorModal";
import { ScratchpadDrawer } from "./components/ScratchpadDrawer";
import { MuslimModeDrawer } from "./components/MuslimModeDrawer";
import { MusicStudioDrawer } from "./components/MusicStudioDrawer";
import { DashboardView } from "./components/DashboardView";
import { ExamSimulator } from "./components/ExamSimulator";
import { LivePracticeMode } from "./components/LivePracticeMode";
import { CarGameMode } from "./components/CarGameMode";
import { ReelMode } from "./components/ReelMode";
import { CalcGymMode } from "./components/CalcGymMode";
import { AITutorPanel } from "./components/AITutorPanel";
import { PlaybookView } from "./components/PlaybookView";

const STATS_LOCAL_KEY = "veloucat_user_stats_v1";
const SETTINGS_LOCAL_KEY = "veloucat_settings_v1";

const DEFAULT_STATS: UserStatsState = {
  bestVR: 0,
  bestDM: 0,
  bestQR: 0,
  bestSJTBand: 4,
  totalDrills: 0,
  gymHighScore: 0,
  carHighScore: 0,
  reelSolved: 0,
  streakDays: 1,
  history: [],
};

const DEFAULT_PRAYERS: PrayerTimes = {
  fajr: "05:00",
  zuhr: "12:35",
  asr: "16:10",
  maghrib: "18:05",
  isha: "19:30",
};

const PRAYER_LIST: Array<{ key: keyof PrayerTimes; label: string }> = [
  { key: "fajr", label: "Fajr" },
  { key: "zuhr", label: "Zuhr" },
  { key: "asr", label: "Asr" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isha", label: "Isha" },
];

export default function App() {
  const [section, setSection] = useState<AppSection>("dashboard");
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);

  // Theme & Muslim Mode & Study Tools
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [muslimModeEnabled, setMuslimModeEnabled] = useState(false);
  const [prayerAlertsEnabled, setPrayerAlertsEnabled] = useState(true);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes>(DEFAULT_PRAYERS);
  const [activePrayerAlert, setActivePrayerAlert] = useState<string | null>(null);
  const lastFiredMinuteRef = useRef<string>("");

  const [calcOpen, setCalcOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpadNotes, setScratchpadNotes] = useState("");
  const [muslimDrawerOpen, setMuslimDrawerOpen] = useState(false);
  const [musicDrawerOpen, setMusicDrawerOpen] = useState(false);
  const [audioActive, setAudioActive] = useState(false);

  // Stats & Deep-linked AI Tutor prompt
  const [stats, setStats] = useState<UserStatsState>(DEFAULT_STATS);
  const [seededTutorPrompt, setSeededTutorPrompt] = useState<string | null>(null);
  const [seededTutorQ, setSeededTutorQ] = useState<UCATQuestion | null>(null);

  // 1. Load local settings & stats on boot, test Firestore connection
  useEffect(() => {
    testConnection().catch(() => {});
    try {
      const rawSettings = localStorage.getItem(SETTINGS_LOCAL_KEY);
      if (rawSettings) {
        const s = JSON.parse(rawSettings);
        if (s.theme === "dark" || s.theme === "light") setTheme(s.theme);
        if (typeof s.muslimModeEnabled === "boolean")
          setMuslimModeEnabled(s.muslimModeEnabled);
        if (typeof s.prayerAlertsEnabled === "boolean")
          setPrayerAlertsEnabled(s.prayerAlertsEnabled);
        if (s.prayerTimes) setPrayerTimes({ ...DEFAULT_PRAYERS, ...s.prayerTimes });
      }
      const rawStats = localStorage.getItem(STATS_LOCAL_KEY);
      if (rawStats) {
        setStats({ ...DEFAULT_STATS, ...JSON.parse(rawStats) });
      }
    } catch {
      // ignore storage parse failure
    }
  }, []);

  // 2. Apply Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // 3. Persist settings locally + to Firestore when signed in & hydrated
  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_LOCAL_KEY,
        JSON.stringify({
          theme,
          muslimModeEnabled,
          prayerAlertsEnabled,
          prayerTimes,
        })
      );
    } catch {
      // ignore storage error
    }
    if (user && hydratedUidRef.current === user.uid) {
      savePrivateSettings(user.uid, user.email || "candidate@veloucat.app", {
        theme,
        muslimModeEnabled,
        prayerAlertsEnabled,
        ...prayerTimes,
      }).catch(console.error);
    }
  }, [theme, muslimModeEnabled, prayerAlertsEnabled, prayerTimes, user]);

  // 4. Persist guest stats locally
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(STATS_LOCAL_KEY, JSON.stringify(stats));
      } catch {
        // ignore
      }
    }
  }, [stats, user]);

  // 5. Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        hydratedUidRef.current = null;
        return;
      }
      setAuthError(null);
      try {
        await ensureUserProfile(nextUser);
        const [profile, priv, remoteHistory] = await Promise.all([
          loadUserProfile(nextUser.uid),
          loadPrivateSettings(nextUser.uid),
          fetchDrillSessions(nextUser.uid),
        ]);

        if (priv) {
          if (priv.theme === "dark" || priv.theme === "light") setTheme(priv.theme);
          if (typeof priv.muslimModeEnabled === "boolean")
            setMuslimModeEnabled(priv.muslimModeEnabled);
          if (typeof priv.prayerAlertsEnabled === "boolean")
            setPrayerAlertsEnabled(priv.prayerAlertsEnabled);
          setPrayerTimes({
            fajr: priv.fajr || DEFAULT_PRAYERS.fajr,
            zuhr: priv.zuhr || DEFAULT_PRAYERS.zuhr,
            asr: priv.asr || DEFAULT_PRAYERS.asr,
            maghrib: priv.maghrib || DEFAULT_PRAYERS.maghrib,
            isha: priv.isha || DEFAULT_PRAYERS.isha,
          });
        }
        hydratedUidRef.current = nextUser.uid;

        setStats((prev) => ({
          ...prev,
          bestVR: Math.max(prev.bestVR, Number(profile?.bestVR || 0)),
          bestDM: Math.max(prev.bestDM, Number(profile?.bestDM || 0)),
          bestQR: Math.max(prev.bestQR, Number(profile?.bestQR || 0)),
          bestSJTBand: Math.min(
            prev.bestSJTBand,
            Number(profile?.bestSJTBand || 4)
          ),
          totalDrills: Math.max(prev.totalDrills, Number(profile?.totalDrills || 0)),
          gymHighScore: Math.max(
            prev.gymHighScore,
            Number(profile?.gymHighScore || 0)
          ),
          carHighScore: Math.max(
            prev.carHighScore,
            Number(profile?.carHighScore || 0)
          ),
          reelSolved: Math.max(prev.reelSolved, Number(profile?.reelSolved || 0)),
          streakDays: Math.max(prev.streakDays, Number(profile?.streakDays || 1)),
          history:
            Array.isArray(remoteHistory) && remoteHistory.length > 0
              ? remoteHistory.map((h: any) => ({
                  id: h.id,
                  mode: h.mode || "drill",
                  subtest: h.subtest || "MIXED",
                  scoreLabel:
                    h.summary ||
                    `${h.correctCount || 0}/${h.totalQuestions || 0}`,
                  accuracyPct: h.totalQuestions
                    ? Math.round((h.correctCount / h.totalQuestions) * 100)
                    : 0,
                  avgTimeSec: h.avgTimeSec || 0,
                  timestamp: Date.now(),
                }))
              : prev.history,
        }));
      } catch (err) {
        hydratedUidRef.current = nextUser.uid;
        console.error("Error hydrating signed-in user:", err);
        setAuthError(
          err instanceof Error
            ? err.message
            : "Signed in, but could not sync cloud profile."
        );
      }
    });
    return () => unsub();
  }, []);

  // 6. Global Keyboard Shortcuts (Alt+C Calc, Alt+V Scratchpad outside Exam)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "c") {
        e.preventDefault();
        setCalcOpen((v) => !v);
      } else if (k === "v") {
        e.preventDefault();
        setScratchpadOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // 7. Muslim Mode Prayer Alert Loop (checks HH:MM every 15s)
  useEffect(() => {
    if (!muslimModeEnabled || !prayerAlertsEnabled) return;

    const chimeAlert = () => {
      try {
        const ctx = new AudioContext();
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.18);
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            ctx.currentTime + i * 0.18 + 0.45
          );
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.18);
          osc.stop(ctx.currentTime + i * 0.18 + 0.5);
        });
        setTimeout(() => ctx.close().catch(() => {}), 1500);
      } catch {
        // audio blocked
      }
    };

    const checkNow = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      if (lastFiredMinuteRef.current === hhmm) return;

      for (const p of PRAYER_LIST) {
        if (prayerTimes[p.key] === hhmm) {
          lastFiredMinuteRef.current = hhmm;
          setActivePrayerAlert(
            `It is ${p.label} time (${hhmm}). Pause your timer when convenient for Salah.`
          );
          chimeAlert();
          break;
        }
      }
    };

    checkNow();
    const id = setInterval(checkNow, 15000);
    return () => clearInterval(id);
  }, [muslimModeEnabled, prayerAlertsEnabled, prayerTimes]);

  const handleAuthClick = async () => {
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (user) {
        await signOutUser();
      } else {
        await signInWithGoogle();
      }
    } catch (err) {
      console.error("Auth action error:", err);
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAskTutorFromQuestion = (q: UCATQuestion) => {
    setSeededTutorQ(q);
    setSeededTutorPrompt(
      `Walk me through why the official answer is right for "${q.prompt.slice(
        0,
        90
      )}..." and how to avoid the trap fast.`
    );
    setSection("tutor");
  };

  const handleExamOrDrillComplete = (summary: {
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
  }) => {
    const accuracyPct = summary.totalQuestions
      ? Math.round((summary.correctCount / summary.totalQuestions) * 100)
      : 0;

    setStats((prev) => {
      const next: UserStatsState = {
        ...prev,
        bestVR: Math.max(prev.bestVR, summary.vrScaled || 0),
        bestDM: Math.max(prev.bestDM, summary.dmScaled || 0),
        bestQR: Math.max(prev.bestQR, summary.qrScaled || 0),
        bestSJTBand: summary.sjtBand
          ? Math.min(prev.bestSJTBand, summary.sjtBand)
          : prev.bestSJTBand,
        totalDrills: prev.totalDrills + 1,
        history: [
          {
            id: `sess-${Date.now()}`,
            mode: summary.mode,
            subtest: summary.subtest,
            scoreLabel: summary.summaryText,
            accuracyPct,
            avgTimeSec: summary.avgTimeSec,
            timestamp: Date.now(),
          },
          ...prev.history,
        ].slice(0, 20),
      };

      if (user) {
        updateUserStats(user.uid, {
          bestVR: next.bestVR,
          bestDM: next.bestDM,
          bestQR: next.bestQR,
          bestSJTBand: next.bestSJTBand,
          totalDrills: next.totalDrills,
        }).catch(console.error);

        saveDrillSession(user.uid, {
          mode: summary.mode,
          subtest: summary.subtest,
          correctCount: summary.correctCount,
          totalQuestions: summary.totalQuestions,
          scaledScore: summary.scaledScore,
          band: summary.band,
          avgTimeSec: summary.avgTimeSec,
          summary: summary.summaryText,
        }).catch(console.error);
      }
      return next;
    });
  };

  // Top-level 5 single-line nav groups (strict 3-zone header discipline)
  const navGroupActive = (group: "dash" | "sim" | "live" | "arcade" | "guide") => {
    if (group === "dash") return section === "dashboard";
    if (group === "sim") return section === "exam" || section === "drill";
    if (group === "live") return section === "live-practice" || section === "tutor";
    if (group === "arcade")
      return section === "car-game" || section === "reel" || section === "calc-gym";
    return section === "playbook";
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Global Top Header (Strictly 3 zones: Brand — 5 single-line nav links — 1 primary CTA) */}
        <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            {/* Zone 1: Brand */}
            <button
              type="button"
              onClick={() => setSection("dashboard")}
              className="flex items-center gap-2.5 shrink-0 text-left"
            >
              <div className="w-7 h-7 rounded-lg bg-sky-600 text-white font-mono font-bold text-sm flex items-center justify-center">
                V
              </div>
              <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap">
                VeloUCAT
              </span>
            </button>

            {/* Zone 2: 5 Single-Line Nav Links */}
            <nav className="hidden md:flex items-center gap-1">
              {[
                { label: "Dashboard", target: "dashboard" as AppSection, g: "dash" as const },
                { label: "Exam & Drill", target: "exam" as AppSection, g: "sim" as const },
                { label: "Live & Tutor", target: "live-practice" as AppSection, g: "live" as const },
                { label: "Car & Reels", target: "car-game" as AppSection, g: "arcade" as const },
                { label: "Playbook", target: "playbook" as AppSection, g: "guide" as const },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSection(item.target)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    navGroupActive(item.g)
                      ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: 1 Primary CTA */}
            <button
              type="button"
              onClick={handleAuthClick}
              disabled={authLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap transition-colors shrink-0"
            >
              {user ? (
                <>
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="max-w-[120px] truncate">
                    {user.displayName?.split(" ")[0] || "Sign Out"}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  {authLoading ? "Signing in..." : "Sign In"}
                </>
              )}
            </button>
          </div>
        </header>

        {authError && (
          <div className="bg-rose-600 text-white px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3">
            <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="p-1 rounded hover:bg-rose-700 shrink-0"
                aria-label="Dismiss auth error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Sub-Bar: Workspace Utility Controls + Mobile Mode Switcher */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
            {/* Context Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "dashboard", label: "Overview" },
                  { id: "exam", label: "2h Exam Sim" },
                  { id: "drill", label: "Drill Mode" },
                  { id: "live-practice", label: "Live Practice" },
                  { id: "car-game", label: "3D Car Game" },
                  { id: "reel", label: "Reel Feed" },
                  { id: "calc-gym", label: "Calc Gym" },
                  { id: "tutor", label: "AI Tutor" },
                  { id: "playbook", label: "Playbook" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    section === tab.id
                      ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Study Utilities: Theme, Muslim Mode, Music Studio, Calc, Notes */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalcOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Calculator className="w-3.5 h-3.5" />
                Calc
              </button>
              <button
                type="button"
                onClick={() => setScratchpadOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <StickyNote className="w-3.5 h-3.5" />
                Notes
              </button>
              <button
                type="button"
                onClick={() => setMusicDrawerOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                  audioActive
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                Audio
              </button>
              <button
                type="button"
                onClick={() => setMuslimDrawerOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                  muslimModeEnabled
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                Muslim Mode
              </button>
              <button
                type="button"
                onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
                aria-label="Toggle Light/Dark theme"
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {theme === "light" ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Active Prayer Time Alert Banner */}
        {activePrayerAlert && (
          <div className="bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
              <span>{activePrayerAlert}</span>
              <button
                type="button"
                onClick={() => setActivePrayerAlert(null)}
                className="p-1 rounded hover:bg-emerald-700"
                aria-label="Dismiss prayer alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Active Workspace */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          {section === "dashboard" && (
            <DashboardView
              stats={stats}
              displayName={user?.displayName || "Candidate"}
              isSignedIn={Boolean(user)}
              onNavigate={setSection}
            />
          )}

          {section === "exam" && (
            <ExamSimulator
              mode="exam"
              onOpenCalculator={() => setCalcOpen(true)}
              onOpenScratchpad={() => setScratchpadOpen(true)}
              onAskTutor={handleAskTutorFromQuestion}
              onSessionComplete={handleExamOrDrillComplete}
            />
          )}

          {section === "drill" && (
            <ExamSimulator
              mode="drill"
              onOpenCalculator={() => setCalcOpen(true)}
              onOpenScratchpad={() => setScratchpadOpen(true)}
              onAskTutor={handleAskTutorFromQuestion}
              onSessionComplete={handleExamOrDrillComplete}
            />
          )}

          {section === "live-practice" && (
            <LivePracticeMode
              userUid={user?.uid || null}
              onOpenCalculator={() => setCalcOpen(true)}
              onRecordQuestionSolved={(correct) => {
                setStats((prev) => {
                  const next = {
                    ...prev,
                    totalDrills: prev.totalDrills + (correct ? 1 : 0),
                  };
                  if (user && correct) {
                    updateUserStats(user.uid, {
                      totalDrills: next.totalDrills,
                    }).catch(console.error);
                  }
                  return next;
                });
              }}
            />
          )}

          {section === "car-game" && (
            <CarGameMode
              bestScore={stats.carHighScore}
              onScoreUpdate={(val) => {
                setStats((prev) => {
                  if (val <= prev.carHighScore) return prev;
                  if (user) {
                    updateUserStats(user.uid, { carHighScore: val }).catch(
                      console.error
                    );
                  }
                  return { ...prev, carHighScore: val };
                });
              }}
            />
          )}

          {section === "reel" && (
            <ReelMode
              totalReelSolved={stats.reelSolved}
              onReelAnswered={(correct) => {
                setStats((prev) => {
                  const nextSolved = prev.reelSolved + (correct ? 1 : 0);
                  if (user && correct) {
                    updateUserStats(user.uid, { reelSolved: nextSolved }).catch(
                      console.error
                    );
                  }
                  return { ...prev, reelSolved: nextSolved };
                });
              }}
              onAskTutor={handleAskTutorFromQuestion}
            />
          )}

          {section === "calc-gym" && (
            <CalcGymMode
              highScore={stats.gymHighScore}
              onHighScoreUpdate={(val) => {
                setStats((prev) => {
                  if (val <= prev.gymHighScore) return prev;
                  if (user) {
                    updateUserStats(user.uid, { gymHighScore: val }).catch(
                      console.error
                    );
                  }
                  return { ...prev, gymHighScore: val };
                });
              }}
            />
          )}

          {section === "tutor" && (
            <AITutorPanel
              userUid={user?.uid || null}
              activeQuestion={seededTutorQ}
              seededPrompt={seededTutorPrompt}
              onClearSeededPrompt={() => setSeededTutorPrompt(null)}
            />
          )}

          {section === "playbook" && <PlaybookView />}
        </main>

        {/* Global Floating Study Tools & Persistent Audio/Prayer Drawers */}
        <CalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />
        <ScratchpadDrawer
          open={scratchpadOpen}
          onClose={() => setScratchpadOpen(false)}
          notes={scratchpadNotes}
          onChange={setScratchpadNotes}
        />
        <MuslimModeDrawer
          open={muslimDrawerOpen}
          onClose={() => setMuslimDrawerOpen(false)}
          enabled={muslimModeEnabled}
          onToggleEnabled={setMuslimModeEnabled}
          alertsEnabled={prayerAlertsEnabled}
          onToggleAlerts={setPrayerAlertsEnabled}
          times={prayerTimes}
          onChangeTimes={setPrayerTimes}
          activeAlert={activePrayerAlert}
          onDismissAlert={() => setActivePrayerAlert(null)}
        />
        <MusicStudioDrawer
          open={musicDrawerOpen}
          onClose={() => setMusicDrawerOpen(false)}
          onAudioActiveChange={setAudioActive}
        />
      </div>
    </ErrorBoundary>
  );
}
