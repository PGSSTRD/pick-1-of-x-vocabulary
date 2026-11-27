import type { Pass, SetId } from "../content/types";
import { SET_IDS } from "../content/types";

export interface RuntimeContentConfig {
  preview: boolean;
  selectedSetIds: SetId[];
  trialsPerSet: number;
  passes: Pass[];
  choiceCounts: Record<Pass, number[]>;
}

const strictConfig: RuntimeContentConfig = {
  preview: false,
  selectedSetIds: [...SET_IDS],
  trialsPerSet: 5,
  passes: ["easy", "extended"],
  choiceCounts: {
    easy: [2, 3, 3, 4, 4],
    extended: [4, 5, 5, 6, 6],
  },
};

function parseSelectedSets(value: string | undefined): SetId[] {
  if (!value) return ["001"];
  const selected = value.split(",").map((part) => part.trim()).filter(Boolean);
  if (selected.length === 0 || selected.some((id) => !SET_IDS.includes(id as SetId))) {
    throw new Error(`VITE_PREVIEW_SETS contains an unsupported set ID: "${value}".`);
  }
  return selected as SetId[];
}

function parsePositiveInteger(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!/^[1-6]$/.test(value)) throw new Error(`Expected an integer from 1 through 6, received "${value}".`);
  return Number(value);
}

function parseChoiceCounts(value: string | undefined, count: number): number[] {
  const values = (value ?? "2,3,3,4,4")
    .split(",")
    .map((part) => Number(part.trim()));
  if (values.length !== count || values.some((entry) => !Number.isInteger(entry) || entry < 2 || entry > 6)) {
    throw new Error(`Choice counts must contain ${count} integers from 2 through 6.`);
  }
  return values;
}

export function runtimeContentConfig(): RuntimeContentConfig {
  if (!import.meta.env.DEV || import.meta.env.VITE_CONTENT_PREVIEW !== "true") {
    return strictConfig;
  }
  const trialsPerSet = parsePositiveInteger(import.meta.env.VITE_PREVIEW_TRIALS_PER_SET, 1);
  const passes = (import.meta.env.VITE_PREVIEW_PASSES ?? "easy")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (passes.length === 0 || passes.some((pass) => pass !== "easy" && pass !== "extended")) {
    throw new Error('VITE_PREVIEW_PASSES may contain only "easy" and/or "extended".');
  }
  const easy = parseChoiceCounts(import.meta.env.VITE_PREVIEW_EASY_CHOICES, trialsPerSet);
  const extended = parseChoiceCounts(import.meta.env.VITE_PREVIEW_EXTENDED_CHOICES, trialsPerSet);
  return {
    preview: true,
    selectedSetIds: parseSelectedSets(import.meta.env.VITE_PREVIEW_SETS),
    trialsPerSet,
    passes: passes as Pass[],
    choiceCounts: { easy, extended },
  };
}
