import { parseReactionsJson, selectReaction } from "./reactions";

const validJson = JSON.stringify({
  levels: [
    {
      id: "failure",
      success: false,
      percentage_low: 0,
      percentage_high: 79,
      play_sound: true,
      iteration_start: 1,
      iteration_stop: 3,
      name: "try",
      filetype: "mp3",
      random_pool: false,
      suffixes: ["-01", "-02", "-03"],
    },
    {
      id: "success",
      success: true,
      percentage_low: 80,
      percentage_high: 100,
      play_sound: true,
      iteration_start: null,
      iteration_stop: null,
      name: "great",
      filetype: "mp3",
      random_pool: true,
      suffixes: ["-01", "-02"],
    },
  ],
  game: [],
});

describe("reaction configuration", () => {
  it("parses a valid configuration", () => {
    const result = parseReactionsJson(validJson);
    expect(result.issues).toEqual([]);
    expect(result.config?.levels).toHaveLength(2);
  });

  it("selects success and failure rules by score and streak", () => {
    const config = parseReactionsJson(validJson).config!;
    expect(selectReaction(config, "levels", 60, false, 1)).toMatchObject({
      id: "failure",
      filename: "try-01.mp3",
    });
    expect(selectReaction(config, "levels", 60, false, 3)).toMatchObject({
      filename: "try-03.mp3",
    });
    expect(selectReaction(config, "levels", 60, false, 4)).toBeNull();
    expect(selectReaction(config, "levels", 80, true, 2, () => 0.9)).toMatchObject({
      id: "success",
      filename: "great-02.mp3",
    });
  });

  it("rejects invalid ranges and silent file metadata", () => {
    const value = JSON.parse(validJson);
    value.levels[0].percentage_low = 90;
    value.levels[0].percentage_high = 10;
    value.levels.push({
      ...value.levels[0],
      id: "silent",
      play_sound: false,
      name: "not-silent",
      filetype: "mp3",
    });
    const result = parseReactionsJson(JSON.stringify(value));
    expect(result.config).toBeNull();
    expect(result.issues.some((issue) => issue.code === "REACTIONS-SCORE")).toBe(true);
    expect(result.issues.some((issue) => issue.code === "REACTIONS-FILES")).toBe(true);
  });
});
