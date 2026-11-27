import { SET_IDS, type Content, type ContentIssue, type ContentResult, type RawContent, type SetId, type Trial } from "./types";
import type { RuntimeContentConfig } from "../config/runtime";
import { PASS_SEQUENCE } from "./sets";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseInteger = (value: unknown): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  return Number.parseInt(value, 10);
};

export function parseContent(input: unknown, config?: RuntimeContentConfig): ContentResult {
  const issues: ContentIssue[] = [];
  if (!isRecord(input) || !Array.isArray(input.object_list) || !Array.isArray(input.trial_list)) {
    return {
      content: null,
      issues: [{ code: "DEV-DATA-01", message: "Content must contain object_list and trial_list arrays." }],
    };
  }

  const raw = input as unknown as RawContent;
  const activeSets = new Set(config?.selectedSetIds ?? SET_IDS);
  const trialsPerSet = config?.trialsPerSet ?? 5;
  const objectsById = new Map<string, { id: string; stimulus: string }>();
  const trialsBySetId = new Map<SetId, Trial[]>(SET_IDS.map((id) => [id, []]));

  raw.object_list.forEach((object, index) => {
    const location = `object_list[${index}]`;
    if (!isRecord(object) || typeof object.object_id !== "string" || typeof object.stimulus !== "string") {
      issues.push({ code: "DEV-DATA-03", message: "Each object requires string object_id and stimulus fields.", location });
      return;
    }
    const id = object.object_id.trim();
    const stimulus = object.stimulus.trim();
    if (!id || !stimulus) {
      issues.push({ code: "DEV-DATA-03", message: "Object identifiers and stimuli cannot be empty.", location });
      return;
    }
    if (objectsById.has(id)) {
      issues.push({ code: "DEV-DATA-02", message: `Duplicate object_id "${id}".`, location });
      return;
    }
    objectsById.set(id, { id, stimulus });
  });

  const trialKeys = new Set<string>();
  raw.trial_list.forEach((trial, index) => {
    const location = `trial_list[${index}]`;
    if (!isRecord(trial)) {
      issues.push({ code: "DEV-DATA-03", message: "Each trial must be an object.", location });
      return;
    }
    const trialId = typeof trial.trial_id === "string" ? trial.trial_id.trim() : "";
    const levelId = typeof trial.level_id === "string" ? trial.level_id.trim() : "";
    const targetId = typeof trial.target_id === "string" ? trial.target_id.trim() : "";
    const arraySize = parseInteger(trial.array_size);
    const choicesRaw = trial.obj_array;

    if (!trialId || !levelId || !targetId) {
      issues.push({ code: "DEV-DATA-03", message: "Trial identifiers and target_id cannot be empty.", location });
    }
    if (!SET_IDS.includes(levelId as SetId)) {
      issues.push({ code: "DEV-DATA-10", message: `Unsupported level_id "${levelId}".`, location });
      return;
    }
    if (!activeSets.has(levelId as SetId)) return;
    const key = `${levelId}/${trialId}`;
    if (trialKeys.has(key)) {
      issues.push({ code: "DEV-DATA-02", message: `Duplicate trial key "${key}".`, location });
    }
    trialKeys.add(key);
    if (arraySize === null || arraySize < 2 || arraySize > 6) {
      issues.push({ code: "DEV-DATA-04", message: "array_size must be an integer from 2 through 6.", location });
    }
    if (!Array.isArray(choicesRaw)) {
      issues.push({ code: "DEV-DATA-05", message: "obj_array must be an array.", location });
      return;
    }
    if (arraySize !== choicesRaw.length) {
      issues.push({ code: "DEV-DATA-05", message: "obj_array length must equal array_size.", location });
    }

    const choices: Trial["choices"] = [];
    const choiceIds = new Set<string>();
    const positions = new Set<string>();
    choicesRaw.forEach((choice, choiceIndex) => {
      const choiceLocation = `${location}.obj_array[${choiceIndex}]`;
      if (!isRecord(choice) || typeof choice.obj_id !== "string" || !Array.isArray(choice.pos) || choice.pos.length !== 2) {
        issues.push({ code: "DEV-DATA-09", message: "Each choice requires obj_id and a two-value position.", location: choiceLocation });
        return;
      }
      const row = parseInteger(choice.pos[0]);
      const column = parseInteger(choice.pos[1]);
      const objectId = choice.obj_id.trim();
      if (row === null || column === null) {
        issues.push({ code: "DEV-DATA-09", message: "Choice positions must be non-negative integer pairs.", location: choiceLocation });
        return;
      }
      if (!objectsById.has(objectId)) {
        issues.push({ code: "DEV-DATA-06", message: `Choice references unknown object "${objectId}".`, location: choiceLocation });
      }
      if (choiceIds.has(objectId)) {
        issues.push({ code: "DEV-DATA-08", message: `Choice object "${objectId}" is repeated.`, location: choiceLocation });
      }
      const position = `${row}:${column}`;
      if (positions.has(position)) {
        issues.push({ code: "DEV-DATA-09", message: `Position "${position}" is repeated.`, location: choiceLocation });
      }
      choiceIds.add(objectId);
      positions.add(position);
      choices.push({ row, column, objectId });
    });

    if (!objectsById.has(targetId)) {
      issues.push({ code: "DEV-DATA-06", message: `target_id "${targetId}" does not identify an object.`, location });
    }
    const targetCount = choices.filter((choice) => choice.objectId === targetId).length;
    if (targetCount !== 1) {
      issues.push({ code: "DEV-DATA-07", message: `Target "${targetId}" must appear exactly once in obj_array; found ${targetCount}.`, location });
    }
    if (arraySize !== null && arraySize >= 2 && arraySize <= 6) {
      trialsBySetId.get(levelId as SetId)?.push({
        id: trialId,
        setId: levelId as SetId,
        declaredArraySize: arraySize,
        targetId,
        choices,
      });
    }
  });

  for (const setId of activeSets) {
    const trials = trialsBySetId.get(setId) ?? [];
    if (trials.length !== trialsPerSet) {
      issues.push({ code: "DEV-DATA-10", message: `Set ${setId} must have exactly ${trialsPerSet} configured trial${trialsPerSet === 1 ? "" : "s"}; found ${trials.length}.`, location: `set ${setId}` });
    } else {
      const targetIds = new Set(trials.map((trial) => trial.targetId));
      if (targetIds.size !== trialsPerSet) {
        issues.push({ code: "DEV-DATA-11", message: `Set ${setId} must have ${trialsPerSet} distinct target${trialsPerSet === 1 ? "" : "s"}.`, location: `set ${setId}` });
      }
      if (!config?.preview) for (const trial of trials) {
        if (trial.choices.length < 6) {
          issues.push({ code: "DEV-DATA-12", message: `Trial ${setId}/${trial.id} lacks enough authored choices for the extended 6-choice pass.`, location: `trial ${setId}/${trial.id}` });
        }
      }
    }
  }

  const sequence = config?.preview
    ? config.passes.flatMap((pass) => config.selectedSetIds.map((setId) => ({ setId, pass })))
    : [...PASS_SEQUENCE];
  const content: Content = {
    objectsById,
    trialsBySetId,
    source: raw,
    runtime: {
      preview: config?.preview ?? false,
      selectedSetIds: [...activeSets],
      sequence,
      choiceCounts: config?.choiceCounts ?? {
        easy: [2, 3, 3, 4, 4],
        extended: [4, 5, 5, 6, 6],
      },
    },
  };
  return { content, issues };
}

export function parseContentJson(json: string, config?: RuntimeContentConfig): ContentResult {
  try {
    return parseContent(JSON.parse(json) as unknown, config);
  } catch (error) {
    return {
      content: null,
      issues: [{
        code: "DEV-DATA-01",
        message: error instanceof Error ? `Invalid JSON: ${error.message}` : "Invalid JSON.",
      }],
    };
  }
}
