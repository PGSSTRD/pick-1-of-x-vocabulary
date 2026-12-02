import type { Attempt } from "./progression";
const PREFIX = "pick-1-of-x:v1:";

export interface OutcomeCounters {
  successes_set: number;
  failures_set: number;
  successes_game: number;
  failures_game: number;
}

export const EMPTY_OUTCOME_COUNTERS: OutcomeCounters = {
  successes_set: 0,
  failures_set: 0,
  successes_game: 0,
  failures_game: 0,
};

export function advanceOutcomeCounters(
  counters: OutcomeCounters,
  scope: "set" | "game",
  success: boolean,
): OutcomeCounters {
  const successKey = `successes_${scope}` as const;
  const failureKey = `failures_${scope}` as const;
  return success
    ? { ...counters, [successKey]: counters[successKey] + 1, [failureKey]: 0 }
    : { ...counters, [successKey]: 0, [failureKey]: counters[failureKey] + 1 };
}

export interface SavedProgress {
  schemaVersion: 1;
  contentFingerprint: string;
  sequenceIndex: number;
  attemptNumber: number;
  attemptTrialIds: string[];
  answerIndex: number;
  correctCount: number;
  savedAt: string;
  completed: boolean;
  cumulativeCorrect?: number;
  cumulativeMaximum?: number;
  outcomeCounters?: OutcomeCounters;
  reactionFile?: string | null;
}

export function progressKey(language: string): string {
  return `${PREFIX}${language}`;
}

export function saveProgress(
  language: string,
  contentFingerprint: string,
  attempt: Attempt,
  cumulativeCorrect = 0,
  cumulativeMaximum = 0,
  outcomeCounters: OutcomeCounters = EMPTY_OUTCOME_COUNTERS,
  reactionFile: string | null = null,
): void {
  const value: SavedProgress = {
    schemaVersion: 1,
    contentFingerprint,
    sequenceIndex: attempt.sequenceIndex,
    attemptNumber: attempt.attemptNumber,
    attemptTrialIds: attempt.trials.map((trial) => trial.trial.id),
    answerIndex: attempt.answerIndex,
    correctCount: attempt.correctCount,
    savedAt: new Date().toISOString(),
    completed: false,
    cumulativeCorrect,
    cumulativeMaximum,
    outcomeCounters,
    reactionFile,
  };
  localStorage.setItem(progressKey(language), JSON.stringify(value));
}

export function loadProgress(language: string, contentFingerprint: string): SavedProgress | null {
  const raw = localStorage.getItem(progressKey(language));
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    localStorage.removeItem(progressKey(language));
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const value = parsed as Partial<SavedProgress>;
  const valid =
    value.schemaVersion === 1 &&
    value.contentFingerprint === contentFingerprint &&
    Number.isInteger(value.sequenceIndex) &&
    (value.sequenceIndex ?? -1) >= 0 &&
    (value.sequenceIndex ?? 100) < 100 &&
    Number.isInteger(value.attemptNumber) &&
    (value.attemptNumber ?? 0) >= 1 &&
    Array.isArray(value.attemptTrialIds) &&
    value.attemptTrialIds.length > 0 &&
    value.attemptTrialIds.length <= 5 &&
    Number.isInteger(value.answerIndex) &&
    (value.answerIndex ?? -1) >= 0 &&
    (value.answerIndex ?? 6) <= value.attemptTrialIds.length &&
    Number.isInteger(value.correctCount) &&
    (value.correctCount ?? -1) >= 0 &&
    (value.correctCount ?? 6) <= 5 &&
    typeof value.savedAt === "string";
  if (!valid) {
    localStorage.removeItem(progressKey(language));
    return null;
  }
  return value as SavedProgress;
}

export function clearProgress(language: string): void {
  localStorage.removeItem(progressKey(language));
}

export function saveCompletion(
  language: string,
  contentFingerprint: string,
  attempt: Attempt,
  cumulativeCorrect: number,
  cumulativeMaximum: number,
  outcomeCounters: OutcomeCounters,
  reactionFile: string | null,
): void {
  const saved: SavedProgress = {
    schemaVersion: 1,
    contentFingerprint,
    sequenceIndex: attempt.sequenceIndex,
    attemptNumber: attempt.attemptNumber,
    attemptTrialIds: attempt.trials.map((trial) => trial.trial.id),
    answerIndex: 5,
    correctCount: attempt.correctCount,
    savedAt: new Date().toISOString(),
    completed: true,
    cumulativeCorrect,
    cumulativeMaximum,
    outcomeCounters,
    reactionFile,
  };
  localStorage.setItem(progressKey(language), JSON.stringify(saved));
}
