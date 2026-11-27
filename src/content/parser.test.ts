import { parseContent, parseContentJson } from "./parser";
import { validRawContent } from "../test/fixtures";
import type { RuntimeContentConfig } from "../config/runtime";

describe("content parser", () => {
  it("normalizes a valid six-set release fixture", () => {
    const result = parseContent(validRawContent());
    expect(result.issues).toEqual([]);
    expect(result.content?.trialsBySetId.get("001")).toHaveLength(5);
    expect(result.content?.trialsBySetId.get("006")).toHaveLength(5);
    expect(result.content?.trialsBySetId.get("001")?.[0].declaredArraySize).toBe(6);
  });

  it.each([0, 1, 7, 9])("rejects array_size %s", (arraySize) => {
    const raw = validRawContent();
    raw.trial_list[0].array_size = String(arraySize);
    const result = parseContent(raw);
    expect(result.issues.some((issue) => issue.code === "DEV-DATA-04")).toBe(true);
  });

  it("requires the target to appear exactly once", () => {
    const raw = validRawContent();
    raw.trial_list[0].obj_array = raw.trial_list[0].obj_array.filter(
      (choice) => choice.obj_id !== raw.trial_list[0].target_id,
    );
    raw.trial_list[0].array_size = "5";
    const result = parseContent(raw);
    expect(result.issues.some((issue) => issue.code === "DEV-DATA-07")).toBe(true);
  });

  it("detects duplicate positions and objects", () => {
    const raw = validRawContent();
    raw.trial_list[0].obj_array[1].obj_id = raw.trial_list[0].obj_array[0].obj_id;
    raw.trial_list[0].obj_array[1].pos = [...raw.trial_list[0].obj_array[0].pos];
    const result = parseContent(raw);
    expect(result.issues.some((issue) => issue.code === "DEV-DATA-08")).toBe(true);
    expect(result.issues.some((issue) => issue.code === "DEV-DATA-09")).toBe(true);
  });

  it("reports malformed JSON without throwing", () => {
    const result = parseContentJson('{"object_list": [}');
    expect(result.content).toBeNull();
    expect(result.issues[0].code).toBe("DEV-DATA-01");
  });

  it("requires five distinct targets per set", () => {
    const raw = validRawContent();
    raw.trial_list[1].target_id = raw.trial_list[0].target_id;
    const result = parseContent(raw);
    expect(result.issues.some((issue) => issue.code === "DEV-DATA-11")).toBe(true);
  });

  it("can preview a configured valid set without validating unrelated incomplete sets", () => {
    const raw = validRawContent();
    const preview: RuntimeContentConfig = {
      preview: true,
      selectedSetIds: ["001"],
      trialsPerSet: 1,
      passes: ["easy"],
      choiceCounts: { easy: [2], extended: [4] },
    };
    raw.trial_list = raw.trial_list.filter((trial) => trial.level_id === "001").slice(0, 1);
    const result = parseContent(raw, preview);
    expect(result.issues).toEqual([]);
    expect(result.content?.runtime.sequence).toEqual([{ setId: "001", pass: "easy" }]);
    expect(result.content?.trialsBySetId.get("001")).toHaveLength(1);
  });

  it("still reports malformed selected trials in preview mode", () => {
    const raw = validRawContent();
    raw.trial_list = raw.trial_list.filter((trial) => trial.level_id === "001").slice(0, 1);
    raw.trial_list[0].array_size = "9";
    const preview: RuntimeContentConfig = {
      preview: true,
      selectedSetIds: ["001"],
      trialsPerSet: 1,
      passes: ["easy"],
      choiceCounts: { easy: [2], extended: [4] },
    };
    const result = parseContent(raw, preview);
    expect(result.issues.some((issue) => issue.code === "DEV-DATA-04")).toBe(true);
  });
});
