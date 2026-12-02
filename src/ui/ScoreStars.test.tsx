import { act, render, screen } from "@testing-library/react";
import { ScoreStars, cumulativeScorePercentage, scoreAssets } from "./ScoreStars";

describe("ScoreStars", () => {
  it("rounds percentages down and represents odd tenths with half stars", () => {
    expect(scoreAssets(79)).toEqual([
      "./assets/icons/star.svg",
      "./assets/icons/star.svg",
      "./assets/icons/star.svg",
      "./assets/icons/star-half-outline.svg",
      "./assets/icons/star-outline.svg",
    ]);
    expect(scoreAssets(80)).toEqual([
      "./assets/icons/star.svg",
      "./assets/icons/star.svg",
      "./assets/icons/star.svg",
      "./assets/icons/star.svg",
      "./assets/icons/star-outline.svg",
    ]);
  });

  it("reveals earned positions one at a time every half second", () => {
    vi.useFakeTimers();
    const { container } = render(<ScoreStars percentage={80} />);
    expect(container.querySelectorAll('img[src="./assets/icons/star-outline.svg"]')).toHaveLength(5);
    act(() => vi.advanceTimersByTime(250));
    expect(container.querySelectorAll('img[src="./assets/icons/star.svg"]')).toHaveLength(1);
    act(() => vi.advanceTimersByTime(900));
    expect(container.querySelectorAll('img[src="./assets/icons/star.svg"]')).toHaveLength(4);
    expect(screen.getByLabelText("80% set score")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("rounds cumulative completion scores down to 80, 90, or 100", () => {
    expect(cumulativeScorePercentage(48, 60)).toBe(80);
    expect(cumulativeScorePercentage(53, 60)).toBe(80);
    expect(cumulativeScorePercentage(54, 60)).toBe(90);
    expect(cumulativeScorePercentage(59, 60)).toBe(90);
    expect(cumulativeScorePercentage(60, 60)).toBe(100);
  });

  it("rotates all five stars only after a 100% score has finished appearing", () => {
    vi.useFakeTimers();
    const { container } = render(<ScoreStars percentage={100} />);
    act(() => vi.advanceTimersByTime(1600));
    expect(container.querySelectorAll(".star-spin")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(100));
    expect(container.querySelectorAll(".star-spin")).toHaveLength(5);
    vi.useRealTimers();
  });

});
