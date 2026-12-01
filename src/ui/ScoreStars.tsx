import { useEffect, useState } from "react";

interface ScoreStarsProps {
  percentage: number;
}

export function scoreAssets(percentage: number): string[] {
  const tenths = Math.floor(Math.max(0, Math.min(100, percentage)) / 10);
  const fullStars = Math.floor(tenths / 2);
  const hasHalfStar = tenths % 2 === 1;
  return Array.from({ length: 5 }, (_, index) => {
    if (index < fullStars) return "./assets/icons/star.svg";
    if (index === fullStars && hasHalfStar) return "./assets/icons/star-half-outline.svg";
    return "./assets/icons/star-outline.svg";
  });
}

export function cumulativeScorePercentage(correct: number, maximum: number): number {
  if (maximum <= 0) return 100;
  return Math.max(0, Math.min(100, Math.floor((correct / maximum) * 10) * 10));
}

export function ScoreStars({ percentage }: ScoreStarsProps) {
  const assets = scoreAssets(percentage);
  const earnedPositions = assets.reduce(
    (count, asset) => asset.endsWith("star-outline.svg") ? count : count + 1,
    0,
  );
  const [revealedPositions, setRevealedPositions] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || earnedPositions === 0) {
      setRevealedPositions(earnedPositions);
      return;
    }
    setRevealedPositions(0);
    const timers = Array.from({ length: earnedPositions }, (_, index) =>
      window.setTimeout(() => setRevealedPositions(index + 1), 500 + index * 600),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [earnedPositions, percentage]);

  return (
    <div className="score-stars" aria-label={`${Math.floor(percentage / 10) * 10}% set score`}>
      {assets.map((asset, index) => (
        <img
          key={index}
          className={index < revealedPositions && asset.endsWith("/star.svg") ? "star-pop" : undefined}
          src={index < revealedPositions ? asset : "./assets/icons/star-outline.svg"}
          alt=""
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
