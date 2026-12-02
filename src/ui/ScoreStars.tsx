import { useEffect, useRef, useState } from "react";

interface ScoreStarsProps {
  percentage: number;
  celebrationSound?: string;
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

export function ScoreStars({
  percentage,
  celebrationSound = "./assets/audios/celebration-ta-da.mp3",
}: ScoreStarsProps) {
  const assets = scoreAssets(percentage);
  const earnedPositions = assets.reduce(
    (count, asset) => asset.endsWith("star-outline.svg") ? count : count + 1,
    0,
  );
  const [revealedPositions, setRevealedPositions] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const celebrationPlayed = useRef(false);
  const celebrationAudio = useRef<AudioBuffer | null>(null);
  const celebrationContext = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (percentage < 100 || typeof AudioContext === "undefined") return;
    const context = new AudioContext();
    celebrationContext.current = context;
    let cancelled = false;
    const request = new XMLHttpRequest();
    request.open("GET", celebrationSound, true);
    request.responseType = "arraybuffer";
    request.onload = async () => {
      if (cancelled || (request.status !== 0 && request.status !== 200)) return;
      try {
        celebrationAudio.current = await context.decodeAudioData(request.response.slice(0));
      } catch {
        celebrationAudio.current = null;
      }
    };
    request.send();
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [celebrationSound, percentage]);

  const playCelebrationSound = async () => {
    if (celebrationPlayed.current || !celebrationAudio.current || !celebrationContext.current) return;
    celebrationPlayed.current = true;
    try {
      const context = celebrationContext.current;
      await context.resume();
      const source = context.createBufferSource();
      source.buffer = celebrationAudio.current;
      source.connect(context.destination);
      source.start();
    } catch {
      celebrationPlayed.current = false;
    }
  };

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || earnedPositions === 0) {
      setRevealedPositions(earnedPositions);
      setCelebrating(!reduceMotion && percentage >= 100);
      return;
    }
    setRevealedPositions(0);
    setCelebrating(false);
    const timers = Array.from({ length: earnedPositions }, (_, index) =>
      window.setTimeout(() => setRevealedPositions(index + 1), 250 + index * 300),
    );
    if (earnedPositions === 5 && percentage >= 100) {
      timers.push(window.setTimeout(() => setCelebrating(true), 1700));
    }
    return () => timers.forEach(window.clearTimeout);
  }, [earnedPositions, percentage]);

  return (
    <div className="score-stars" aria-label={`${Math.floor(percentage / 10) * 10}% set score`}>
      {assets.map((asset, index) => (
        <img
          key={index}
          className={[
            index < revealedPositions && asset.endsWith("/star.svg") ? "star-pop" : "",
            celebrating ? "star-spin" : "",
          ].filter(Boolean).join(" ")}
          src={index < revealedPositions ? asset : "./assets/icons/star-outline.svg"}
          alt=""
          aria-hidden="true"
          onAnimationStart={(event) => {
            if (
              event.animationName !== "star-celebration" ||
              index !== 0
            ) return;
            void playCelebrationSound();
          }}
        />
      ))}
    </div>
  );
}
