import { CHOICE_COUNTS, PASS_SEQUENCE } from "../content/sets";
import type { Content, Pass, SetId, Trial } from "../content/types";
import { shuffle, type RandomSource } from "./random";
import type { SavedProgress } from "./persistence";

export interface SequenceEntry {
  setId: SetId;
  pass: Pass;
}

export interface PresentedTrial {
  trial: Trial;
  choiceIds: string[];
  position: number;
  choiceCount: number;
}

export interface Attempt {
  sequenceIndex: number;
  attemptNumber: number;
  trials: PresentedTrial[];
  answerIndex: number;
  correctCount: number;
}

export function choiceCountFor(pass: Pass, answerIndex: number, counts = CHOICE_COUNTS): number {
  const count = counts[pass][answerIndex];
  if (count === undefined) {
    throw new Error(`Answer index ${answerIndex} is outside a five-trial attempt.`);
  }
  return count;
}

export function createAttempt(
  content: Content,
  sequenceIndex: number,
  attemptNumber: number,
  random: RandomSource,
): Attempt {
  const entry = content.runtime.sequence[sequenceIndex] ?? PASS_SEQUENCE[sequenceIndex];
  if (!entry) throw new Error(`Sequence index ${sequenceIndex} is outside the MVP progression.`);
  const authoredTrials = content.trialsBySetId.get(entry.setId) ?? [];
  const expectedTrials = content.runtime.choiceCounts[entry.pass].length;
  if (authoredTrials.length !== expectedTrials) {
    throw new Error(`Set ${entry.setId} does not contain exactly ${expectedTrials} configured trials.`);
  }
  const orderedTrials = shuffle(authoredTrials, random);
  return createAttemptFromOrder(entry.setId, entry.pass, sequenceIndex, attemptNumber, orderedTrials, random, content.runtime.choiceCounts);
}

function createAttemptFromOrder(
  setId: SetId,
  pass: Pass,
  sequenceIndex: number,
  attemptNumber: number,
  orderedTrials: Trial[],
  random: RandomSource,
  choiceCounts: Record<Pass, number[]>,
): Attempt {
  return {
    sequenceIndex,
    attemptNumber,
    answerIndex: 0,
    correctCount: 0,
    trials: orderedTrials.map((trial, index) => {
      const choiceCount = choiceCountFor(pass, index, choiceCounts);
      const foils = trial.choices.filter((choice) => choice.objectId !== trial.targetId);
      if (foils.length < choiceCount - 1) {
        throw new Error(`Trial ${setId}/${trial.id} needs ${choiceCount} choices but has too few foils.`);
      }
      const selectedFoils = shuffle(foils, random).slice(0, choiceCount - 1);
      return {
        trial,
        choiceIds: shuffle([trial.targetId, ...selectedFoils.map((foil) => foil.objectId)], random),
        position: index,
        choiceCount,
      };
    }),
  };
}

export function restoreAttempt(
  content: Content,
  progress: SavedProgress,
  random: RandomSource,
): Attempt {
  const entry = content.runtime.sequence[progress.sequenceIndex];
  if (!entry) throw new Error("Saved sequence index is no longer available.");
  const available = content.trialsBySetId.get(entry.setId) ?? [];
  const byId = new Map(available.map((trial) => [trial.id, trial]));
  const ordered = progress.attemptTrialIds.map((id) => byId.get(id));
  if (ordered.some((trial) => !trial)) {
    throw new Error("Saved trial order no longer matches the content.");
  }
  const attempt = createAttemptFromOrder(
    entry.setId,
    entry.pass,
    progress.sequenceIndex,
    progress.attemptNumber,
    ordered as Trial[],
    random,
    content.runtime.choiceCounts,
  );
  return {
    ...attempt,
    answerIndex: progress.answerIndex,
    correctCount: progress.correctCount,
  };
}

export function retryAttempt(
  content: Content,
  current: Attempt,
  random: RandomSource,
): Attempt {
  return createAttempt(content, current.sequenceIndex, current.attemptNumber + 1, random);
}

export function applySelection(attempt: Attempt, selectedObjectId: string): {
  attempt: Attempt;
  correct: boolean;
  finished: boolean;
  targetId: string;
} {
  const presented = attempt.trials[attempt.answerIndex];
  if (!presented) throw new Error("No active trial is available for selection.");
  if (!presented.choiceIds.includes(selectedObjectId)) {
    throw new Error(`Selection "${selectedObjectId}" is not displayed.`);
  }
  const correct = selectedObjectId === presented.trial.targetId;
  return {
    attempt: {
      ...attempt,
      answerIndex: attempt.answerIndex + 1,
      correctCount: attempt.correctCount + (correct ? 1 : 0),
    },
    correct,
    finished: attempt.answerIndex === attempt.trials.length - 1,
    targetId: presented.trial.targetId,
  };
}

export const passedAttempt = (attempt: Attempt): boolean =>
  attempt.correctCount / attempt.trials.length >= 0.8;
