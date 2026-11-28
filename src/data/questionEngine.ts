import { QuestionAttempt, SubtestCode, UCATQuestion } from "../types/ucat";
import { VR_BANK } from "./vrBank";
import { getDMQuestionPool } from "./dmBank";
import { generateQRQuestionSet } from "./qrGenerator";
import { SJT_BANK } from "./sjtBank";

export const OFFICIAL_SUBTEST_TIMINGS = {
  VR: { name: "Verbal Reasoning", fullQuestions: 44, fullMinutes: 22, targetPerQ: 30 },
  DM: { name: "Decision Making", fullQuestions: 35, fullMinutes: 37, targetPerQ: 63 },
  QR: { name: "Quantitative Reasoning", fullQuestions: 36, fullMinutes: 26, targetPerQ: 43 },
  SJT: { name: "Situational Judgement", fullQuestions: 69, fullMinutes: 26, targetPerQ: 22 },
} as const;

export const MOTIVATIONAL_QUOTES: string[] = [
  "Speed follows pattern recognition. Every trap you spot now saves 30 seconds on test day!",
  "Top-decile UCAT scorers don't solve every trap—they flag fast, breathe, and bank easy marks.",
  "Clean reset! Treat each question like a fresh patient chart—zero carryover stress.",
  "Precision under time pressure is a muscle. Your reaction latency is getting sharper.",
  "Remember: zero negative marking in UCAT. Never leave a question blank!",
  "Stay anchored in the passage text—your outside assumptions belong outside the exam room.",
  "Steady pace beats panic. You're building real Pearson VUE muscle memory right now.",
  "Every missed question in practice is one trap you won't fall for in the real exam.",
];

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildQuestionBatch(
  subtest: SubtestCode | "MIXED" | "FULL",
  count: number
): UCATQuestion[] {
  if (subtest === "VR") {
    // Keep VR passages grouped cleanly (4 questions per passage!)
    return VR_BANK.slice(0, Math.min(count, VR_BANK.length));
  }
  if (subtest === "DM") {
    const pool = getDMQuestionPool();
    return shuffleArray(pool).slice(0, Math.min(count, pool.length));
  }
  if (subtest === "QR") {
    return generateQRQuestionSet(count);
  }
  if (subtest === "SJT") {
    return shuffleArray(SJT_BANK).slice(0, Math.min(count, SJT_BANK.length));
  }

  // MIXED or FULL
  const perSection = Math.max(2, Math.floor(count / 4));
  const vrPart = VR_BANK.slice(0, Math.min(perSection, VR_BANK.length));
  const dmPart = shuffleArray(getDMQuestionPool()).slice(0, perSection);
  const qrPart = generateQRQuestionSet(perSection);
  const sjtPart = shuffleArray(SJT_BANK).slice(0, Math.max(2, count - vrPart.length - dmPart.length - qrPart.length));

  if (subtest === "FULL") {
    // Strict UCAT official section order: VR -> DM -> QR -> SJT
    return [...vrPart, ...dmPart, ...qrPart, ...sjtPart];
  }
  return shuffleArray([...vrPart, ...dmPart, ...qrPart, ...sjtPart]);
}

export function evaluateQuestionAttempt(
  question: UCATQuestion,
  selectedOption: number | undefined,
  selectedSyllogism: ("Yes" | "No" | null)[] | undefined,
  timeSpentSec: number,
  flagged: boolean
): QuestionAttempt {
  if (question.kind === "dm-syllogism" && question.statements) {
    const total = question.statements.length;
    let matches = 0;
    question.statements.forEach((st, idx) => {
      if (selectedSyllogism?.[idx] === st.answer) matches += 1;
    });
    // Real UCAT DM 5-statement scoring: 5/5 = 2 marks, 4/5 = 1 mark, <=3 = 0 marks
    const marksEarned = matches === total ? 2 : matches === total - 1 ? 1 : 0;
    return {
      questionId: question.id,
      subtest: question.subtest,
      selectedSyllogism,
      isCorrect: marksEarned === 2,
      marksEarned,
      maxMarks: 2,
      timeSpentSec,
      flagged,
    };
  }

  if (question.kind === "sjt-rating") {
    const correctIdx = question.correctIndex ?? 0;
    if (selectedOption === undefined) {
      return {
        questionId: question.id,
        subtest: question.subtest,
        selectedOption,
        isCorrect: false,
        marksEarned: 0,
        maxMarks: 2,
        timeSpentSec,
        flagged,
      };
    }
    const diff = Math.abs(selectedOption - correctIdx);
    const marksEarned = diff === 0 ? 2 : diff === 1 ? 1 : 0;
    return {
      questionId: question.id,
      subtest: question.subtest,
      selectedOption,
      isCorrect: diff === 0,
      marksEarned,
      maxMarks: 2,
      timeSpentSec,
      flagged,
    };
  }

  const isCorrect =
    selectedOption !== undefined && selectedOption === question.correctIndex;
  return {
    questionId: question.id,
    subtest: question.subtest,
    selectedOption,
    isCorrect,
    marksEarned: isCorrect ? 1 : 0,
    maxMarks: 1,
    timeSpentSec,
    flagged,
  };
}

export function mapToScaledScore(accuracyRatio: number): number {
  const clamped = Math.max(0, Math.min(1, accuracyRatio));
  return Math.round(300 + clamped * 600);
}

export function mapToSJTBand(markRatio: number): 1 | 2 | 3 | 4 {
  if (markRatio >= 0.8) return 1;
  if (markRatio >= 0.62) return 2;
  if (markRatio >= 0.42) return 3;
  return 4;
}
