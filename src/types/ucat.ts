export type SubtestCode = "VR" | "DM" | "QR" | "SJT";

export type QuestionKind =
  | "vr-tfct"
  | "vr-mcq"
  | "dm-syllogism"
  | "dm-mcq"
  | "qr-table"
  | "sjt-rating";

export interface SyllogismStatement {
  text: string;
  answer: "Yes" | "No";
}

export interface TableData {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  footnote?: string;
}

export interface UCATQuestion {
  id: string;
  subtest: SubtestCode;
  kind: QuestionKind;
  passageId?: string;
  passageTitle?: string;
  stimulus: string;
  table?: TableData;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  // For DM 5-statement Yes/No syllogisms (real UCAT 2-mark format)
  statements?: SyllogismStatement[];
  explanation: string;
  trapNote: string;
  targetSeconds: number;
}

export interface QuestionAttempt {
  questionId: string;
  subtest: SubtestCode;
  selectedOption?: number;
  selectedSyllogism?: ("Yes" | "No" | null)[];
  isCorrect: boolean;
  marksEarned: number;
  maxMarks: number;
  timeSpentSec: number;
  flagged: boolean;
}

export type AppSection =
  | "dashboard"
  | "exam"
  | "drill"
  | "live-practice"
  | "car-game"
  | "reel"
  | "calc-gym"
  | "tutor"
  | "playbook";

export interface PrayerTimes {
  fajr: string;
  zuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface UserStatsState {
  bestVR: number;
  bestDM: number;
  bestQR: number;
  bestSJTBand: number;
  totalDrills: number;
  gymHighScore: number;
  carHighScore: number;
  reelSolved: number;
  streakDays: number;
  history: Array<{
    id: string;
    mode: string;
    subtest: string;
    scoreLabel: string;
    accuracyPct: number;
    avgTimeSec: number;
    timestamp: number;
  }>;
}

export type ChatTopic = "VR" | "DM" | "QR" | "SJT" | "STRATEGY" | "GENERAL";

export interface ChatMessageItem {
  id: string;
  role: "user" | "model";
  text: string;
  svgDiagram?: string;
  createdAt: number;
}

export interface ChatThreadItem {
  id: string;
  title: string;
  topic: ChatTopic;
  questionRef?: string;
  updatedAt: number;
  messages: ChatMessageItem[];
}
