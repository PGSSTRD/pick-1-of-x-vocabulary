export interface LocalAudioPlayback {
  stop: () => void;
}

export async function playLocalAudio(src: string): Promise<LocalAudioPlayback> {
  const context = new AudioContext();
  await context.resume();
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
  const buffer = await context.decodeAudioData(data.slice(0));
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
  let stopped = false;
  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      try {
        source.stop();
      } catch {
        // The source may already have ended.
      }
    },
  };
}
