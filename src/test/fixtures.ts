import type { RawContent } from "../content/types";
import { parseContent } from "../content/parser";

const letters = ["a", "c", "m", "n", "p", "t"];
const words = ["bat", "can", "cap", "cat", "man", "map"];

export function validRawContent(): RawContent {
  const object_list = [...letters, ...words].map((object_id) => ({ object_id, stimulus: object_id }));
  const targets: Record<string, string[]> = {
    "001": letters.slice(1),
    "002": letters.slice(1),
    "003": letters.slice(1),
    "004": words.slice(0, 5),
    "005": words.slice(0, 5),
    "006": words.slice(0, 5),
  };
  const trial_list = Object.entries(targets).flatMap(([level_id, levelTargets]) =>
    levelTargets.map((target_id, index) => {
      const pool = Number(level_id) <= 3 ? letters : words;
      return {
        trial_id: `${index + 1}`.padStart(3, "0"),
        level_id,
        array_size: "6",
        target_id,
        obj_array: pool.map((obj_id, position) => ({
          pos: [`${Math.floor(position / 3)}`, `${position % 3}`] as [string, string],
          obj_id,
        })),
      };
    }),
  );
  return { object_list, trial_list };
}

export function validContent() {
  const result = parseContent(validRawContent());
  if (!result.content || result.issues.length) {
    throw new Error(`Test fixture is invalid: ${result.issues.map((issue) => issue.message).join("; ")}`);
  }
  return result.content;
}
