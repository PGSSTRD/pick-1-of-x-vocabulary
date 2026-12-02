import { createAttempt } from "./progression";
import { seededRandom } from "./random";
import { advanceOutcomeCounters, loadProgress, progressKey, saveProgress, EMPTY_OUTCOME_COUNTERS } from "./persistence";
import { validContent } from "../test/fixtures";

describe("progress persistence", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips valid progress", () => {
    const attempt = createAttempt(validContent(), 0, 1, seededRandom(1));
    saveProgress("english", "fingerprint", attempt);
    expect(loadProgress("english", "fingerprint")).toMatchObject({
      sequenceIndex: 0,
      attemptNumber: 1,
      answerIndex: 0,
      correctCount: 0,
    });
  });

  it("discards progress for another content fingerprint", () => {
    const attempt = createAttempt(validContent(), 0, 1, seededRandom(1));
    saveProgress("english", "old", attempt);
    expect(loadProgress("english", "new")).toBeNull();
    expect(localStorage.getItem(progressKey("english"))).toBeNull();
  });

  it("discards corrupt storage", () => {
    localStorage.setItem(progressKey("english"), "{");
    expect(loadProgress("english", "fingerprint")).toBeNull();
    expect(localStorage.getItem(progressKey("english"))).toBeNull();
  });

  it("increments and resets set and game outcome streaks independently", () => {
    const setFailure = advanceOutcomeCounters(EMPTY_OUTCOME_COUNTERS, "set", false);
    expect(setFailure).toMatchObject({ failures_set: 1, successes_set: 0 });
    const secondSetFailure = advanceOutcomeCounters(setFailure, "set", false);
    expect(secondSetFailure.failures_set).toBe(2);
    const setSuccess = advanceOutcomeCounters(secondSetFailure, "set", true);
    expect(setSuccess).toMatchObject({ successes_set: 1, failures_set: 0 });
    const gameSuccess = advanceOutcomeCounters(setSuccess, "game", true);
    expect(gameSuccess).toMatchObject({ successes_game: 1, failures_game: 0 });
    expect(gameSuccess.successes_set).toBe(1);
  });
});
