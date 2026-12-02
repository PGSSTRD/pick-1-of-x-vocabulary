import { useEffect, useMemo, useRef, useState } from "react";
import { SET_DEFINITIONS } from "../content/sets";
import type { Content } from "../content/types";
import {
  applySelection,
  createAttempt,
  passedAttempt,
  restoreAttempt,
  retryAttempt,
  type Attempt,
  type PresentedTrial,
} from "../game/progression";
import { browserRandom } from "../game/random";
import { clearProgress, loadProgress, saveCompletion, saveProgress } from "../game/persistence";
import { audioUrl, imageUrl } from "../media/resolver";
import { emitEvent } from "../reporting/events";
import { AudioButton } from "./AudioButton";
import { ScoreStars, cumulativeScorePercentage } from "./ScoreStars";
import { selectReaction } from "../content/reactions";
import { playLocalAudio } from "../media/playLocalAudio";
import {
  advanceOutcomeCounters,
  EMPTY_OUTCOME_COUNTERS,
  type OutcomeCounters,
} from "../game/persistence";

type ViewStatus = "awaiting" | "feedback" | "transition" | "retry" | "complete";

interface Feedback {
  correct: boolean;
  selectedId: string;
  targetId: string;
  presented: PresentedTrial;
  finished: boolean;
  nextAttempt: Attempt;
}

interface GameProps {
  content: Content;
  language: string;
  fingerprint: string;
}

function stimulusName(content: Content, objectId: string): string {
  return content.objectsById.get(objectId)?.stimulus ?? objectId;
}

export function Game({ content, language, fingerprint }: GameProps) {
  const storageLanguage = content.runtime.preview ? `${language}-preview` : language;
  const initialView = useMemo(() => {
    try {
      const progress = loadProgress(storageLanguage, fingerprint);
      if (!progress) {
        return {
          attempt: createAttempt(content, 0, 1, browserRandom),
          status: "awaiting" as ViewStatus,
          cumulativeCorrect: 0,
          cumulativeMaximum: 0,
          outcomeCounters: EMPTY_OUTCOME_COUNTERS,
          reactionFile: null,
        };
      }
      if (progress.completed) {
        return {
          attempt: createAttempt(content, 0, 1, browserRandom),
          status: "complete" as ViewStatus,
          cumulativeCorrect: progress.cumulativeCorrect ?? 0,
          cumulativeMaximum: progress.cumulativeMaximum ?? 0,
          outcomeCounters: progress.outcomeCounters ?? EMPTY_OUTCOME_COUNTERS,
          reactionFile: null,
        };
      }
      const attempt = restoreAttempt(content, progress, browserRandom);
      if (attempt.answerIndex === 5) {
        if (!passedAttempt(attempt)) return {
          attempt,
          status: "retry" as ViewStatus,
          cumulativeCorrect: progress.cumulativeCorrect ?? 0,
          cumulativeMaximum: progress.cumulativeMaximum ?? 0,
          outcomeCounters: progress.outcomeCounters ?? EMPTY_OUTCOME_COUNTERS,
          reactionFile: null,
        };
        if (attempt.sequenceIndex === content.runtime.sequence.length - 1) {
          return {
            attempt,
            status: "complete" as ViewStatus,
            cumulativeCorrect: progress.cumulativeCorrect ?? 0,
            cumulativeMaximum: progress.cumulativeMaximum ?? 0,
            outcomeCounters: progress.outcomeCounters ?? EMPTY_OUTCOME_COUNTERS,
            reactionFile: null,
          };
        }
        return {
          attempt: createAttempt(content, attempt.sequenceIndex + 1, 1, browserRandom),
          status: "transition" as ViewStatus,
          cumulativeCorrect: progress.cumulativeCorrect ?? 0,
          cumulativeMaximum: progress.cumulativeMaximum ?? 0,
          outcomeCounters: progress.outcomeCounters ?? EMPTY_OUTCOME_COUNTERS,
          reactionFile: null,
        };
      }
      return {
        attempt,
        status: "awaiting" as ViewStatus,
        cumulativeCorrect: progress.cumulativeCorrect ?? 0,
        cumulativeMaximum: progress.cumulativeMaximum ?? 0,
        outcomeCounters: progress.outcomeCounters ?? EMPTY_OUTCOME_COUNTERS,
        reactionFile: null,
      };
    } catch {
      return {
        attempt: createAttempt(content, 0, 1, browserRandom),
        status: "awaiting" as ViewStatus,
        cumulativeCorrect: 0,
        cumulativeMaximum: 0,
        outcomeCounters: EMPTY_OUTCOME_COUNTERS,
        reactionFile: null,
      };
    }
  }, [content, fingerprint, storageLanguage]);
  const [attempt, setAttempt] = useState(initialView.attempt);
  const [status, setStatus] = useState<ViewStatus>(initialView.status);
  const [cumulativeCorrect, setCumulativeCorrect] = useState(initialView.cumulativeCorrect);
  const [cumulativeMaximum, setCumulativeMaximum] = useState(initialView.cumulativeMaximum);
  const [outcomeCounters, setOutcomeCounters] = useState<OutcomeCounters>(initialView.outcomeCounters);
  const [reactionFile, setReactionFile] = useState<string | null>(initialView.reactionFile);
  const [guidancePlaying, setGuidancePlaying] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [transitionPercentage, setTransitionPercentage] = useState(0);
  const [sessionStarted, setSessionStarted] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackTimer = useRef<number | null>(null);
  const attemptStartedAt = useRef(Date.now());
  const sessionStartedAt = useRef(Date.now());
  const playedReactionRef = useRef<string | null>(null);
  const stopReactionRef = useRef<(() => void) | null>(null);

  const entry = content.runtime.sequence[attempt.sequenceIndex];
  const definition = SET_DEFINITIONS[entry.setId];
  const presented = feedback?.presented ?? attempt.trials[attempt.answerIndex];
  const passLabel = entry.pass === "easy" ? "Practice" : "Challenge";

  const guidance = useMemo(() => {
    if (!presented) return null;
    const targetId = presented.trial.targetId;
    if (definition.guidanceKind === "letter-sound" || definition.guidanceKind === "letter-name") {
      return { audio: audioUrl(targetId, definition), image: null, text: null, hiddenTarget: targetId };
    }
    if (definition.guidanceKind === "word-audio") {
      return { audio: audioUrl(targetId, definition), image: null, text: null, hiddenTarget: targetId };
    }
    if (definition.guidanceKind === "picture") {
      return { audio: null, image: imageUrl(targetId), text: null, hiddenTarget: targetId };
    }
    return { audio: null, image: null, text: targetId.toUpperCase(), hiddenTarget: targetId };
  }, [definition, presented]);

  useEffect(() => {
    if (!sessionStarted) {
      emitEvent("user_sessions_data", { type: "session_started", lang: language });
      setSessionStarted(true);
    }
  }, [language, sessionStarted]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [attempt.answerIndex, attempt.sequenceIndex, status]);

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
  }, []);

  useEffect(() => {
    if (!reactionFile || playedReactionRef.current === `${status}:${reactionFile}`) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      playedReactionRef.current = `${status}:${reactionFile}`;
      try {
        const playback = await playLocalAudio(`./lang/${language}/audios/${reactionFile}`);
        if (cancelled) playback.stop();
        else stopReactionRef.current = playback.stop;
      } catch {
        stopReactionRef.current = null;
      }
    }, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopReactionRef.current?.();
      stopReactionRef.current = null;
    };
  }, [language, reactionFile, status]);

  const persist = (
    nextAttempt: Attempt,
    correct = cumulativeCorrect,
    maximum = cumulativeMaximum,
    counters = outcomeCounters,
    file = reactionFile,
  ) => {
    try {
      saveProgress(storageLanguage, fingerprint, nextAttempt, correct, maximum, counters, file);
    } catch {
      // Storage denial leaves gameplay in memory.
    }
  };

  const moveForward = (nextAttempt: Attempt) => {
    setGuidancePlaying(false);
    setFeedback(null);
    if (!nextAttempt.trials[nextAttempt.answerIndex]) return;
    setAttempt(nextAttempt);
    setStatus("awaiting");
    persist(nextAttempt);
  };

  const finishAttempt = (nextAttempt: Attempt) => {
    setGuidancePlaying(false);
    setFeedback(null);
    const durationSeconds = Math.max(0, Math.round((Date.now() - attemptStartedAt.current) / 1000));
    const advanced = passedAttempt(nextAttempt);
    const percentage = Math.floor((nextAttempt.correctCount / nextAttempt.trials.length) * 100);
    const nextSetCounters = advanceOutcomeCounters(outcomeCounters, "set", advanced);
    const setReaction = content.reactions
      ? selectReaction(
          content.reactions,
          "levels",
          percentage,
          advanced,
          advanced ? nextSetCounters.successes_set : nextSetCounters.failures_set,
          browserRandom,
        )
      : null;
    if (setReaction && !setReaction.filename) playedReactionRef.current = null;
    setOutcomeCounters(nextSetCounters);
    setReactionFile(setReaction?.filename ?? null);
    emitEvent("user_sessions_data", {
      type: "set_attempt_completed",
      lang: language,
      level_id: entry.setId,
      pass: entry.pass,
      score: nextAttempt.correctCount,
      max_score: nextAttempt.trials.length,
      advanced,
      duration_seconds: durationSeconds,
    });
    if (!advanced) {
      setAttempt(nextAttempt);
      setFeedback(null);
      setStatus("retry");
      persist(nextAttempt, cumulativeCorrect, cumulativeMaximum, nextSetCounters, setReaction?.filename ?? null);
      return;
    }
    const nextCumulativeCorrect = cumulativeCorrect + nextAttempt.correctCount;
    const nextCumulativeMaximum = cumulativeMaximum + nextAttempt.trials.length;
    setCumulativeCorrect(nextCumulativeCorrect);
    setCumulativeMaximum(nextCumulativeMaximum);
    if (attempt.sequenceIndex === content.runtime.sequence.length - 1) {
      const gamePercentage = cumulativeScorePercentage(nextCumulativeCorrect, nextCumulativeMaximum);
      const gameSucceeded = gamePercentage >= 80;
      const finalCounters = advanceOutcomeCounters(nextSetCounters, "game", gameSucceeded);
      const gameReaction = content.reactions
        ? selectReaction(
            content.reactions,
            "game",
            gamePercentage,
            gameSucceeded,
            gameSucceeded ? finalCounters.successes_game : finalCounters.failures_game,
            browserRandom,
          )
        : null;
      setOutcomeCounters(finalCounters);
      setReactionFile(gameReaction?.filename ?? null);
      emitEvent("user_sessions_data", {
        type: "session_completed",
        lang: language,
        duration_seconds: Math.max(0, Math.round((Date.now() - sessionStartedAt.current) / 1000)),
      });
      try {
        saveCompletion(
          storageLanguage,
          fingerprint,
          nextAttempt,
          nextCumulativeCorrect,
          nextCumulativeMaximum,
          finalCounters,
          gameReaction?.filename ?? null,
        );
      } catch {
        // Completion remains visible for the current session.
      }
      setStatus("complete");
      return;
    }
    const next = createAttempt(content, attempt.sequenceIndex + 1, 1, browserRandom);
    setTransitionPercentage(Math.round((nextAttempt.correctCount / nextAttempt.trials.length) * 100));
    setAttempt(next);
    setFeedback(null);
    attemptStartedAt.current = Date.now();
    setStatus("transition");
    persist(next, nextCumulativeCorrect, nextCumulativeMaximum, nextSetCounters, setReaction?.filename ?? null);
  };

  const select = (selectedId: string) => {
    if (status !== "awaiting" || guidancePlaying) return;
    const currentPresented = attempt.trials[attempt.answerIndex];
    const result = applySelection(attempt, selectedId);
    emitEvent("user_sessions_data", {
      type: "trial_answered",
      lang: language,
      level_id: entry.setId,
      trial_id: currentPresented.trial.id,
      pass: entry.pass,
      is_correct: result.correct,
      choice_count: currentPresented.choiceCount,
    });
    const nextFeedback: Feedback = {
      correct: result.correct,
      selectedId,
      targetId: result.targetId,
      presented: currentPresented,
      finished: result.finished,
      nextAttempt: result.attempt,
    };
    setFeedback(nextFeedback);
    setStatus("feedback");
    persist(result.attempt);
    feedbackTimer.current = window.setTimeout(() => {
      if (result.finished) finishAttempt(result.attempt);
      else moveForward(result.attempt);
    }, result.correct ? 600 : 900);
  };

  const retry = () => {
    stopReactionRef.current?.();
    stopReactionRef.current = null;
    const next = retryAttempt(content, attempt, browserRandom);
    setFeedback(null);
    setAttempt(next);
    setStatus("awaiting");
    setReactionFile(null);
    attemptStartedAt.current = Date.now();
    playedReactionRef.current = null;
    persist(next, cumulativeCorrect, cumulativeMaximum, outcomeCounters, null);
  };

  const restart = () => {
    try {
      clearProgress(storageLanguage);
    } catch {
      // Restart remains available when storage is blocked.
    }
    const next = createAttempt(content, 0, 1, browserRandom);
    setCumulativeCorrect(0);
    setCumulativeMaximum(0);
    setOutcomeCounters(EMPTY_OUTCOME_COUNTERS);
    setReactionFile(null);
    setAttempt(next);
    setFeedback(null);
    setStatus("awaiting");
    attemptStartedAt.current = Date.now();
    sessionStartedAt.current = Date.now();
    persist(next, 0, 0, EMPTY_OUTCOME_COUNTERS, null);
  };

  if (status === "complete") {
    return (
      <main className="game-shell state-page">
        <h1 ref={headingRef} tabIndex={-1}>You finished all the activities!</h1>
        <p>Great work completing Pick 1 of X.</p>
        <div className="transition-actions">
          <button type="button" className="primary-button" onClick={restart}>Start again</button>
          <ScoreStars
            percentage={cumulativeScorePercentage(cumulativeCorrect, cumulativeMaximum)}
            celebrationSound="./assets/audios/applause-ii-faded.mp3"
          />
        </div>
      </main>
    );
  }

  if (status === "retry") {
    return (
      <main className="game-shell state-page">
        <h1 ref={headingRef} tabIndex={-1}>Let's try that set again</h1>
        <p>You answered {attempt.correctCount} of {attempt.trials.length} correctly. We'll practice these again.</p>
        <div className="transition-actions">
          <button type="button" className="primary-button" onClick={retry}>Try again</button>
          <ScoreStars percentage={(attempt.correctCount / attempt.trials.length) * 100} />
        </div>
      </main>
    );
  }

  if (status === "transition") {
    const nextEntry = content.runtime.sequence[attempt.sequenceIndex];
    return (
      <main className="game-shell state-page">
        <h1 ref={headingRef} tabIndex={-1}>Great work</h1>
        <p>Continuing to Set {Number(nextEntry.setId)} ({nextEntry.pass === "easy" ? "Practice" : "Challenge"}).</p>
        <div className="transition-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              stopReactionRef.current?.();
              stopReactionRef.current = null;
              setReactionFile(null);
              playedReactionRef.current = null;
              setStatus("awaiting");
            }}
          >
            Continue
          </button>
          <ScoreStars percentage={transitionPercentage} />
        </div>
      </main>
    );
  }

  if (!presented || !guidance) {
    return null;
  }

  return (
    <main className="game-shell">
      {content.runtime.preview && (
        <div className="preview-banner" role="status">
          Development preview: selected sets only. This mode is disabled in production builds.
        </div>
      )}
      <header className="game-header">
        <span>{definition.label} · {passLabel}</span>
        <span>Trial {attempt.answerIndex + 1} of {attempt.trials.length}</span>
      </header>

      <section className="guidance" aria-labelledby="guidance-heading">
        <h1 id="guidance-heading" ref={headingRef} tabIndex={-1}>Find the matching answer</h1>
        {guidance.audio && (
          <AudioButton
            key={guidance.audio}
            src={guidance.audio}
            label="Listen to the instruction"
            onPlaybackStateChange={setGuidancePlaying}
            autoPlay
          />
        )}
        {guidance.image && <img className="guidance-image" src={guidance.image} alt={stimulusName(content, guidance.hiddenTarget)} />}
        {guidance.text && <div className="guidance-text" aria-label={`Capital ${guidance.text}`}>{guidance.text}</div>}
      </section>

      <section className={`choice-grid choices-${presented.choiceCount}`} aria-label="Answer choices">
        {presented.choiceIds.map((objectId) => {
          const choiceName = stimulusName(content, objectId);
          const selected = feedback?.selectedId === objectId;
          const correctTarget = feedback?.targetId === objectId;
          const classNames = [
            "choice",
            selected ? (feedback?.correct ? "is-correct" : "is-incorrect") : "",
            feedback && correctTarget && !selected ? "is-correct" : "",
          ].filter(Boolean).join(" ");
          const shouldUsePicture = definition.choiceKind === "picture";
          return (
            <button
              type="button"
              className={classNames}
              key={objectId}
              onClick={() => select(objectId)}
              disabled={status === "feedback" || guidancePlaying}
              aria-label={choiceName}
            >
              {shouldUsePicture ? (
                <img src={imageUrl(objectId) ?? ""} alt="" />
              ) : (
                <span className={`choice-text ${definition.choiceKind === "letter" ? "letter-choice" : ""}`}>{choiceName}</span>
              )}
              {feedback && selected && <span className="state-mark" aria-hidden="true">{feedback.correct ? "✓" : "×"}</span>}
            </button>
          );
        })}
      </section>

      <div className="status-message" aria-live="polite">
        {status === "feedback" && feedback ? (
          <span className={feedback.correct ? "correct-message" : "incorrect-message"}>
            {feedback.correct ? "✓ Correct" : `× Not this one. The answer is ${stimulusName(content, feedback.targetId)}.`}
          </span>
        ) : (
          guidancePlaying ? "Listen to the instruction before answering." : "Choose the matching answer."
        )}
      </div>
    </main>
  );
}
