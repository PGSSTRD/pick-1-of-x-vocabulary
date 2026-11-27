import type { SetDefinition } from "../content/types";

const audioNames = new Set(["c", "m", "n", "p", "t", "a"]);
const pictureNames = new Set(["bat", "can", "cap", "cat", "man", "map", "mat", "pan"]);

export function imageUrl(objectId: string): string | null {
  return pictureNames.has(objectId) ? `./assets/images/${objectId}.svg` : null;
}

export function audioUrl(objectId: string, definition: SetDefinition): string | null {
  if (definition.guidanceKind === "letter-sound") {
    return audioNames.has(objectId) ? `./lang/english/audios/letter-${objectId}-sound.mp3` : null;
  }
  if (definition.guidanceKind === "letter-name") {
    return audioNames.has(objectId) ? `./lang/english/audios/letter-${objectId}-name.mp3` : null;
  }
  if (definition.guidanceKind === "word-audio") {
    return pictureNames.has(objectId) ? `./lang/english/audios/word-${objectId}.mp3` : null;
  }
  return null;
}
