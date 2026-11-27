import { useRef, useState } from "react";

interface AudioButtonProps {
  src: string;
  label: string;
}

export function AudioButton({ src, label }: AudioButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);

  const play = async () => {
    try {
      if (!audioRef.current) audioRef.current = new Audio(src);
      audioRef.current.currentTime = 0;
      setPlaying(true);
      await audioRef.current.play();
      setPlayed(true);
    } catch {
      setPlaying(false);
    }
  };

  return (
    <div className="audio-control">
      <button className="audio-button" type="button" onClick={play} aria-label={`${played ? "Play again" : "Play instruction"}: ${label}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 9h5l6-5v16l-6-5H4z" />
        </svg>
        <span>{played ? "Play again" : "Play instruction"}</span>
      </button>
      <audio
        src={src}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        ref={(element) => {
          if (element) audioRef.current = element;
        }}
        hidden
        aria-busy={playing}
      />
    </div>
  );
}
