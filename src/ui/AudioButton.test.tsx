import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AudioButton } from "./AudioButton";

describe("AudioButton", () => {
  it("plays its configured local source and changes to replay state", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<AudioButton src="./lang/english/audios/word-cat.mp3" label="Listen to the instruction" />);

    fireEvent.click(screen.getByRole("button", { name: /Play instruction/ }));

    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: /Play again/ })).toBeInTheDocument();
  });

  it("shows an actionable message when playback fails", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new Error("decode failure"));
    render(<AudioButton src="./lang/english/audios/word-cat.mp3" label="Listen to the instruction" />);

    fireEvent.click(screen.getByRole("button", { name: /Play instruction/ }));

    expect(await screen.findByText("Audio could not play. Please try again.")).toBeInTheDocument();
  });

  it("reports playback activity to its parent", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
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
});
