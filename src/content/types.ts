export const SET_IDS = ["001", "002", "003", "004", "005", "006"] as const;

export type SetId = (typeof SET_IDS)[number];
export type Pass = "easy" | "extended";
export type GuidanceKind = "letter-sound" | "letter-name" | "capital-letter" | "word-audio" | "picture";
export type ChoiceKind = "letter" | "word" | "picture";

export interface RawObject {
  object_id: string;
  stimulus: string;
}

export interface RawChoice {
  pos: [string, string];
  obj_id: string;
}

export interface RawTrial {
  trial_id: string;
  level_id: string;
  array_size: string;
  target_id: string;
  obj_array: RawChoice[];
}

export interface RawContent {
  object_list: RawObject[];
  trial_list: RawTrial[];
}

export interface ContentObject {
  id: string;
  stimulus: string;
}

export interface TrialChoice {
  row: number;
  column: number;
  objectId: string;
}

export interface Trial {
  id: string;
  setId: SetId;
  declaredArraySize: number;
  targetId: string;
  choices: TrialChoice[];
}

export interface Content {
  objectsById: ReadonlyMap<string, ContentObject>;
  trialsBySetId: ReadonlyMap<SetId, readonly Trial[]>;
  source: RawContent;
  runtime: {
    preview: boolean;
    selectedSetIds: SetId[];
    sequence: Array<{ setId: SetId; pass: Pass }>;
    choiceCounts: Record<Pass, number[]>;
  };
  reactions?: import("./reactions").ReactionConfig;
}

export interface ContentIssue {
  code: string;
  message: string;
  location?: string;
}

export interface ContentResult {
  content: Content | null;
  issues: ContentIssue[];
}

export interface SetDefinition {
  id: SetId;
  guidanceKind: GuidanceKind;
  choiceKind: ChoiceKind;
  label: string;
}
