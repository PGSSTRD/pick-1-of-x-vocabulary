import { act, fireEvent, render, screen } from "@testing-library/react";
import { Game } from "./Game";
import { validContent } from "../test/fixtures";

vi.mock("../game/random", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../game/random")>();
  return { ...actual, browserRandom: actual.seededRandom(4) };
});

vi.mock("../media/resolver", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../media/resolver")>();
  return {
    ...actual,
    imageUrl: (objectId: string) => `/images/${objectId}.svg`,
    audioUrl: (objectId: string) => `/audio/${objectId}.mp3`,
  };
});

vi.mock("./AudioButton", () => ({
  AudioButton: ({ src }: { src: string }) => <div data-testid="guidance-audio" data-src={src} />,
}));

describe("Game", () => {
  beforeEach(() => localStorage.clear());

  it("renders the current set and locks an answer after selection", () => {
    vi.useFakeTimers();
    const content = validContent();
    render(<Game content={content} language="english" fingerprint="test" />);
    expect(screen.getByText("Letter sounds · Practice")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^[acmnpt]$/ })).toHaveLength(2);
    const choices = screen.getAllByRole("button", { name: /^[acmnpt]$/ });
    fireEvent.click(choices[0]);
    expect(choices.every((choice) => choice.hasAttribute("disabled"))).toBe(true);
    expect(screen.getByText(/Correct|Not this one/)).toBeInTheDocument();
    fireEvent.click(choices[1]);
    expect(screen.getByText(/Correct|Not this one/)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("announces incorrect feedback and identifies the target", () => {
    vi.useFakeTimers();
    const content = validContent();
    render(<Game content={content} language="english" fingerprint="test" />);
    const choices = screen.getAllByRole("button", { name: /^[acmnpt]$/ });
    expect(screen.getByTestId("guidance-audio")).toBeInTheDocument();
    fireEvent.click(choices[0]);
    expect(screen.getByText(/Correct|Not this one/)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("clears the previous correct marker before the next set", () => {
    vi.useFakeTimers();
    const content = validContent();
    render(<Game content={content} language="english" fingerprint="transition-test" />);

    for (let index = 0; index < 5; index += 1) {
      const choices = screen.getAllByRole("button", { name: /^[acmnpt]$/ });
      const audioSrc = screen.getByTestId("guidance-audio").getAttribute("data-src") ?? "";
      const target = audioSrc.match(/\/audio\/([^.]+)\.mp3$/)?.[1];
      const targetButton = choices.find((choice) => choice.textContent === target);
      if (!targetButton) throw new Error("Target button was not rendered.");
      fireEvent.click(targetButton);
      act(() => vi.runOnlyPendingTimers());
    }

    expect(screen.getByText("Great work")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Trial 1 of 5")).toBeInTheDocument();
    expect(document.querySelector(".choice.is-correct")).toBeNull();
    expect(document.querySelector(".state-mark")).toBeNull();
    vi.useRealTimers();
  });
});
