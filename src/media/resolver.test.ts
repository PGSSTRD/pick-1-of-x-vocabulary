import { SET_DEFINITIONS } from "../content/sets";
import { audioUrl, imageUrl } from "./resolver";

describe("media resolution", () => {
  it("resolves the available pictures", () => {
    expect(imageUrl("cat")).toBe("./assets/images/cat.svg");
    expect(imageUrl("nat")).toBeNull();
  });

  it("keeps letter sound and name files distinct", () => {
    expect(audioUrl("c", SET_DEFINITIONS["001"])).toBe("./lang/english/audios/letter-c-sound.mp3");
    expect(audioUrl("c", SET_DEFINITIONS["002"])).toBe("./lang/english/audios/letter-c-name.mp3");
  });

  it("resolves word audio for the illustrated object pool", () => {
    expect(audioUrl("pan", SET_DEFINITIONS["004"])).toBe("./lang/english/audios/word-pan.mp3");
    expect(audioUrl("ban", SET_DEFINITIONS["005"])).toBe("./lang/english/audios/word-ban.mp3");
  });
});
