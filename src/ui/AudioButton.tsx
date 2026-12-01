import { useRef, useState } from "react";

interface AudioButtonProps {
  src: string;
  label: string;
  onPlaybackStateChange?: (playing: boolean) => void;
}

export function AudioButton({ src, label, onPlaybackStateChange }: AudioButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [error, setError] = useState(false);

  const play = async () => {
    const audio = audioRef.current;
    if (!audio) {
      setError(true);
      return;
    }
    try {
      setError(false);
      audio.pause();
      audio.currentTime = 0;
      setPlaying(true);
      onPlaybackStateChange?.(true);
      await audio.play();
      setPlayed(true);
    } catch {
      setPlaying(false);
      onPlaybackStateChange?.(false);
      setError(true);
    }
  };

  return (
    <div className="audio-control">
      <button className="audio-button" type="button" onClick={play} aria-label={`${played ? "Play again" : "Play instruction"}: ${label}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 9h5l6-5v16l-6-5H4z" />
        </svg>
        <span>{playing ? "Playing…" : played ? "Play again" : "Play instruction"}</span>
      </button>
      <audio
        src={src}
        preload="auto"
        onPlay={() => {
          setPlaying(true);
          onPlaybackStateChange?.(true);
        }}
        onEnded={() => {
          setPlaying(false);
          onPlaybackStateChange?.(false);
        }}
        onPause={() => {
          setPlaying(false);
          onPlaybackStateChange?.(false);
        }}
        onError={() => {
          setPlaying(false);
          onPlaybackStateChange?.(false);
          setError(true);
        }}
        ref={(element) => {
          if (element) audioRef.current = element;
        }}
        hidden
        aria-busy={playing}
      />
      {error && <span className="audio-error" role="status">Audio could not play. Please try again.</span>}
    </div>
  );
}
