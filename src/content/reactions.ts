import type { ContentIssue } from "./types";

export interface ReactionRule {
  id: string;
  success: boolean;
  percentage_low: number;
  percentage_high: number;
  play_sound: boolean;
  iteration_start: number | null;
  iteration_stop: number | null;
  name: string | null;
  filetype: string | null;
  random_pool: boolean;
  suffixes: string[];
}

export interface ReactionConfig {
  levels: ReactionRule[];
  game: ReactionRule[];
}

export interface ReactionSelection {
  id: string;
  filename: string | null;
}

const requiredKeys = [
  "id",
  "success",
  "percentage_low",
  "percentage_high",
  "play_sound",
  "iteration_start",
  "iteration_stop",
  "name",
  "filetype",
  "random_pool",
  "suffixes",
] as const;

export function parseReactionsJson(json: string): { config: ReactionConfig | null; issues: ContentIssue[] } {
  let input: unknown;
  try {
    input = JSON.parse(json);
  } catch (error) {
    return {
      config: null,
      issues: [{
        code: "REACTIONS-JSON",
        message: error instanceof Error ? `Invalid reactions JSON: ${error.message}` : "Invalid reactions JSON.",
      }],
    };
  }
  if (typeof input !== "object" || input === null || !Array.isArray((input as ReactionConfig).levels) || !Array.isArray((input as ReactionConfig).game)) {
    return {
      config: null,
      issues: [{ code: "REACTIONS-ROOT", message: "Reactions must contain levels and game arrays." }],
    };
  }

  const config = input as ReactionConfig;
  const issues: ContentIssue[] = [];
  const ids = new Set<string>();
  for (const scope of ["levels", "game"] as const) {
    for (let index = 0; index < config[scope].length; index += 1) {
      const rule = config[scope][index] as ReactionRule;
      const location = `${scope}[${index}]`;
      if (typeof rule !== "object" || rule === null) {
        issues.push({ code: "REACTIONS-RULE", message: "Each reaction must be an object.", location });
        continue;
      }
      const missing = requiredKeys.filter((key) => !(key in rule));
      if (missing.length) {
        issues.push({ code: "REACTIONS-RULE", message: `Missing fields: ${missing.join(", ")}.`, location });
        continue;
      }
      if (!rule.id || ids.has(rule.id)) issues.push({ code: "REACTIONS-ID", message: `Reaction ID "${rule.id}" is empty or duplicated.`, location });
      ids.add(rule.id);
      if (typeof rule.success !== "boolean" || typeof rule.play_sound !== "boolean" || typeof rule.random_pool !== "boolean") {
        issues.push({ code: "REACTIONS-TYPE", message: "success, play_sound, and random_pool must be booleans.", location });
      }
      if (!Number.isInteger(rule.percentage_low) || !Number.isInteger(rule.percentage_high) || rule.percentage_low < 0 || rule.percentage_high > 100 || rule.percentage_low > rule.percentage_high) {
        issues.push({ code: "REACTIONS-SCORE", message: "Percentage ranges must be integer values between 0 and 100 in ascending order.", location });
      }
      const validIteration = (value: number | null) => value === null || (Number.isInteger(value) && value >= 1);
      if (!validIteration(rule.iteration_start) || !validIteration(rule.iteration_stop)) {
        issues.push({ code: "REACTIONS-ITERATION", message: "Iteration bounds must be null or positive integers.", location });
      }
      if (rule.iteration_start !== null && rule.iteration_stop !== null && rule.iteration_start > rule.iteration_stop) {
        issues.push({ code: "REACTIONS-ITERATION", message: "iteration_start cannot exceed iteration_stop.", location });
      }
      if (rule.iteration_start === null && rule.iteration_stop !== null) {
        issues.push({ code: "REACTIONS-ITERATION", message: "iteration_stop requires iteration_start.", location });
      }
      if (!Array.isArray(rule.suffixes) || rule.suffixes.some((suffix) => typeof suffix !== "string")) {
        issues.push({ code: "REACTIONS-FILES", message: "suffixes must be an array of strings.", location });
      }
      if (rule.play_sound && (!rule.name || rule.filetype !== "mp3")) {
        issues.push({ code: "REACTIONS-FILES", message: "Audible reactions require a name and mp3 filetype.", location });
      }
      if (!rule.play_sound && (rule.name !== null || rule.filetype !== null || rule.suffixes.length !== 0)) {
        issues.push({ code: "REACTIONS-FILES", message: "Silent reactions require null file metadata and an empty suffix list.", location });
      }
    }
  }
  return { config: issues.length ? null : config, issues };
}

export function reactionFilenames(rule: ReactionRule): string[] {
  if (!rule.play_sound || !rule.name || !rule.filetype) return [];
  if (rule.suffixes.length === 0) return [`${rule.name}.${rule.filetype}`];
  return rule.suffixes.map((suffix) => `${rule.name}${suffix}.${rule.filetype}`);
}

export function selectReaction(
  config: ReactionConfig,
  scope: "levels" | "game",
  percentage: number,
  success: boolean,
  iteration: number,
  random: () => number = Math.random,
): ReactionSelection | null {
  const matches = config[scope]
    .filter((rule) =>
      rule.success === success &&
      percentage >= rule.percentage_low &&
      percentage <= rule.percentage_high &&
      (rule.iteration_start === null || iteration >= rule.iteration_start) &&
      (rule.iteration_stop === null || iteration <= rule.iteration_stop),
    )
    .sort((left, right) => {
      const leftSpecificity = (left.iteration_start === null ? 0 : 1) + (left.iteration_stop === null ? 0 : 1);
      const rightSpecificity = (right.iteration_start === null ? 0 : 1) + (right.iteration_stop === null ? 0 : 1);
      return rightSpecificity - leftSpecificity;
    });
  const rule = matches[0];
  if (!rule) return null;
  const filenames = reactionFilenames(rule);
  if (!rule.play_sound || filenames.length === 0) return { id: rule.id, filename: null };
  const poolIndex = rule.random_pool
    ? Math.floor(random() * filenames.length)
    : Math.max(0, iteration - (rule.iteration_start ?? 1)) % filenames.length;
  return { id: rule.id, filename: filenames[poolIndex] };
}
