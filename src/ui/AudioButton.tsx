import { useEffect, useRef, useState } from "react";

interface AudioButtonProps {
  src: string;
  label: string;
  onPlaybackStateChange?: (playing: boolean) => void;
  autoPlay?: boolean;
}

export function AudioButton({ src, label, onPlaybackStateChange, autoPlay = false }: AudioButtonProps) {
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const requestRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [error, setError] = useState(false);
  const autoPlayAttemptedRef = useRef(false);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const contextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      requestRef.current += 1;
      sourceRef.current?.stop();
    };
  }, []);

  const play = async (automatic = false) => {
    const request = ++requestRef.current;
    sourceRef.current?.stop();
    try {
      setError(false);
      const context = contextRef.current ?? new AudioContext();
      contextRef.current = context;
      if (automatic) {
        await Promise.race([
          context.resume(),
          new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error("Autoplay was blocked.")), 250),
          ),
        ]);
      } else {
        await context.resume();
      }
      if (context.state !== "running") {
        throw new Error("The audio context is not running.");
      }
      if (!bufferRef.current) {
        const data = await new Promise<ArrayBuffer>((resolve, reject) => {
          const request = new XMLHttpRequest();
          request.open("GET", src, true);
          request.responseType = "arraybuffer";
          request.onload = () => {
            if (request.status === 0 || request.status === 200) resolve(request.response);
            else reject(new Error(`Audio request failed with status ${request.status}.`));
          };
          request.onerror = () => reject(new Error("Audio request failed."));
          request.send();
        });
        bufferRef.current = await context.decodeAudioData(data.slice(0));
      }
      if (requestRef.current !== request) return;
      const source = context.createBufferSource();
      source.buffer = bufferRef.current;
      source.connect(context.destination);
      sourceRef.current = source;
      source.onended = () => {
        if (sourceRef.current !== source) return;
        sourceRef.current = null;
        setPlaying(false);
        onPlaybackStateChange?.(false);
      };
      source.start();
      setPlaying(true);
      onPlaybackStateChange?.(true);
      setPlayed(true);
    } catch {
      if (requestRef.current !== request) return;
      sourceRef.current = null;
      setPlaying(false);
      onPlaybackStateChange?.(false);
      if (!automatic) setError(true);
    }
  };

  useEffect(() => {
    if (!autoPlay || autoPlayAttemptedRef.current) return;
    const timer = window.setTimeout(() => {
      autoPlayAttemptedRef.current = true;
      void play(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [autoPlay, src]);

  return (
    <div className="audio-control">
      <button className="audio-button" type="button" onClick={() => void play()} aria-label={`${played ? "Play again" : "Play instruction"}: ${label}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 9h5l6-5v16l-6-5H4z" />
        </svg>
        <span>{playing ? "Playing…" : played ? "Play again" : "Play instruction"}</span>
      </button>
      {error && <span className="audio-error" role="status">Audio could not play. Please try again.</span>}
    </div>
  );
}
