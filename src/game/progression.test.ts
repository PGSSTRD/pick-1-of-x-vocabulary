import { applySelection, choiceCountFor, createAttempt, passedAttempt, retryAttempt } from "./progression";
import { seededRandom } from "./random";
import { validContent } from "../test/fixtures";
import { PASS_SEQUENCE } from "../content/sets";

describe("progression", () => {
  it("uses the required easy and extended choice counts", () => {
    expect([0, 1, 2, 3, 4].map((index) => choiceCountFor("easy", index))).toEqual([2, 3, 3, 4, 4]);
    expect([0, 1, 2, 3, 4].map((index) => choiceCountFor("extended", index))).toEqual([4, 5, 5, 6, 6]);
  });

  it("defines the complete six-set, two-pass sequence", () => {
    expect(PASS_SEQUENCE.map((entry) => `${entry.setId}/${entry.pass}`)).toEqual([
      "001/easy",
      "002/easy",
      "003/easy",
      "001/extended",
      "002/extended",
      "003/extended",
      "004/easy",
      "005/easy",
      "006/easy",
      "004/extended",
      "005/extended",
      "006/extended",
    ]);
  });

  it("constructs 2-6 choices with one target", () => {
    const attempt = createAttempt(validContent(), 0, 1, seededRandom(7));
    expect(attempt.trials.map((trial) => trial.choiceCount)).toEqual([2, 3, 3, 4, 4]);
    for (const presented of attempt.trials) {
      expect(presented.choiceIds).toHaveLength(presented.choiceCount);
      expect(new Set(presented.choiceIds)).toHaveLength(presented.choiceCount);
      expect(presented.choiceIds.filter((id) => id === presented.trial.targetId)).toHaveLength(1);
    }
  });

  it("randomizes the same five identities on retry", () => {
    const first = createAttempt(validContent(), 0, 1, seededRandom(1));
    const second = retryAttempt(validContent(), first, seededRandom(2));
    expect(new Set(second.trials.map((trial) => trial.trial.id))).toEqual(new Set(first.trials.map((trial) => trial.trial.id)));
    expect(second.trials.map((trial) => trial.trial.id)).not.toEqual(first.trials.map((trial) => trial.trial.id));
    expect(second.attemptNumber).toBe(2);
  });

  it("advances at four correct answers and retries below four", () => {
    expect(passedAttempt({ ...createAttempt(validContent(), 0, 1, seededRandom(1)), correctCount: 4 })).toBe(true);
    expect(passedAttempt({ ...createAttempt(validContent(), 0, 1, seededRandom(1)), correctCount: 3 })).toBe(false);
  });

  it("rejects a non-displayed selection", () => {
    const attempt = createAttempt(validContent(), 0, 1, seededRandom(1));
    expect(() => applySelection(attempt, "unknown")).toThrow(/not displayed/);
  });

  it("scores the exact target only", () => {
    const attempt = createAttempt(validContent(), 0, 1, seededRandom(1));
    const target = attempt.trials[0].trial.targetId;
    const foil = attempt.trials[0].choiceIds.find((id) => id !== target);
    expect(applySelection(attempt, target).correct).toBe(true);
    expect(applySelection(attempt, foil!).correct).toBe(false);
  });
});
