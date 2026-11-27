import type { Pass, SetDefinition, SetId } from "./types";

export const SET_DEFINITIONS: Record<SetId, SetDefinition> = {
  "001": { id: "001", guidanceKind: "letter-sound", choiceKind: "letter", label: "Letter sounds" },
  "002": { id: "002", guidanceKind: "letter-name", choiceKind: "letter", label: "Letter names" },
  "003": { id: "003", guidanceKind: "capital-letter", choiceKind: "letter", label: "Capital letters" },
  "004": { id: "004", guidanceKind: "word-audio", choiceKind: "picture", label: "Word pictures" },
  "005": { id: "005", guidanceKind: "word-audio", choiceKind: "word", label: "Written words" },
  "006": { id: "006", guidanceKind: "picture", choiceKind: "word", label: "Pictures and words" },
};

export const PASS_SEQUENCE: ReadonlyArray<{ setId: SetId; pass: Pass }> = [
  { setId: "001", pass: "easy" },
  { setId: "002", pass: "easy" },
  { setId: "003", pass: "easy" },
  { setId: "001", pass: "extended" },
  { setId: "002", pass: "extended" },
  { setId: "003", pass: "extended" },
  { setId: "004", pass: "easy" },
  { setId: "005", pass: "easy" },
  { setId: "006", pass: "easy" },
  { setId: "004", pass: "extended" },
  { setId: "005", pass: "extended" },
  { setId: "006", pass: "extended" },
];

export const CHOICE_COUNTS: Record<Pass, readonly number[]> = {
  easy: [2, 3, 3, 4, 4],
  extended: [4, 5, 5, 6, 6],
};
