import { createAttempt } from "./progression";
import { seededRandom } from "./random";
import { loadProgress, progressKey, saveProgress } from "./persistence";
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
});
