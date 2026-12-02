import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AudioButton } from "./AudioButton";

const start = vi.fn();
const stop = vi.fn();
let decodeShouldFail = false;

class MockAudioContext {
  state: AudioContextState = "running";
  destination = {};
  resume = vi.fn().mockResolvedValue(undefined);
  decodeAudioData = vi.fn(async () => {
    if (decodeShouldFail) throw new Error("decode failure");
    return {} as AudioBuffer;
  });
  createBufferSource = vi.fn(() => ({
    buffer: null,
    connect: vi.fn(),
    start,
    stop,
    onended: null,
  }));
}

class MockXMLHttpRequest {
  status = 200;
  response = new ArrayBuffer(8);
  responseType = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  open = vi.fn();
  send = vi.fn(() => this.onload?.());
}

describe("AudioButton", () => {
  beforeEach(() => {
    start.mockClear();
    stop.mockClear();
    decodeShouldFail = false;
    vi.stubGlobal("AudioContext", MockAudioContext);
    vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest);
  });

  it("decodes and plays its configured local source", async () => {
    render(<AudioButton src="./lang/english/audios/word-cat.mp3" label="Listen to the instruction" />);

    fireEvent.click(screen.getByRole("button", { name: /Play instruction/ }));

    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: /Play again/ })).toBeInTheDocument();
  });

  it("shows an actionable message when decoding fails", async () => {
    decodeShouldFail = true;
    render(<AudioButton src="./lang/english/audios/word-cat.mp3" label="Listen to the instruction" />);

    fireEvent.click(screen.getByRole("button", { name: /Play instruction/ }));

    expect(await screen.findByText("Audio could not play. Please try again.")).toBeInTheDocument();
  });

  it("reports playback activity to its parent", async () => {
    const onPlaybackStateChange = vi.fn();
    render(
      <AudioButton
        src="./lang/english/audios/word-cat.mp3"
        label="Listen to the instruction"
        onPlaybackStateChange={onPlaybackStateChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Play instruction/ }));

    await waitFor(() => expect(onPlaybackStateChange).toHaveBeenCalledWith(true));
  });

  it("replays from one decoded buffer", async () => {
    render(<AudioButton src="./lang/english/audios/word-cat.mp3" label="Listen to the instruction" />);
    const button = screen.getByRole("button", { name: /Play instruction/ });

    fireEvent.click(button);
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: /Play again/ }));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(2));
  });

  it("attempts one automatic playback without suppressing manual replay", async () => {
    const { rerender } = render(
      <AudioButton
        src="./lang/english/audios/word-cat.mp3"
        label="Listen to the instruction"
        autoPlay
      />,
    );

    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    rerender(
      <AudioButton
        src="./lang/english/audios/word-cat.mp3"
        label="Listen to the instruction"
        autoPlay
      />,
    );
    expect(start).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: /Play again|Play instruction/ }));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(2));
  });

  it("does not show an error when automatic playback is blocked", async () => {
    vi.stubGlobal("AudioContext", class {
      destination = {};
      resume = vi.fn().mockRejectedValue(new Error("autoplay blocked"));
      decodeAudioData = vi.fn();
      createBufferSource = vi.fn();
    });
    render(
      <AudioButton
        src="./lang/english/audios/word-cat.mp3"
        label="Listen to the instruction"
        autoPlay
      />,
    );

    await waitFor(() => expect(screen.queryByText("Audio could not play. Please try again.")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Play instruction/ })).toBeInTheDocument();
  });
});
