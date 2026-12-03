import { SET_DEFINITIONS } from "../content/sets";
import type { Content, ContentIssue } from "../content/types";
import { audioUrl, imageUrl } from "./resolver";
import { loadLocalArrayBufferWithRetry } from "../content/binary-loader";

export async function validateAndPreloadMedia(content: Content): Promise<ContentIssue[]> {
  const required = new Map<string, string>();
  const issues: ContentIssue[] = [];
  for (const setId of content.runtime.selectedSetIds) {
    const definition = SET_DEFINITIONS[setId];
    for (const trial of content.trialsBySetId.get(setId) ?? []) {
      if (definition.guidanceKind === "picture" || definition.guidanceKind === "word-audio" || definition.guidanceKind === "letter-sound" || definition.guidanceKind === "letter-name") {
        const url = definition.guidanceKind === "picture"
          ? imageUrl(trial.targetId)
          : audioUrl(trial.targetId, definition);
        if (!url) {
          issues.push({
            code: definition.guidanceKind === "picture" ? "DEV-DATA-13" : "DEV-DATA-14",
            message: `No media mapping exists for target "${trial.targetId}" in set ${setId}.`,
            location: `trial ${setId}/${trial.id}`,
          });
        } else {
          required.set(url, `${definition.guidanceKind}:${trial.targetId}`);
        }
      }
      if (definition.choiceKind === "picture") {
        for (const choice of trial.choices) {
          const url = imageUrl(choice.objectId);
          if (!url) {
            issues.push({
              code: "DEV-DATA-13",
              message: `No picture exists for choice "${choice.objectId}".`,
              location: `trial ${setId}/${trial.id}`,
            });
          } else {
            required.set(url, `picture-choice:${choice.objectId}`);
          }
        }
      }
    }
  }

  const results = await Promise.allSettled(
    [...required.keys()].map(async (url) => {
      await loadLocalArrayBufferWithRetry(url);
      return url;
    }),
  );
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      const url = [...required.keys()][index];
      const isAudio = url.endsWith(".mp3");
      issues.push({
        code: isAudio ? "DEV-DATA-14" : "DEV-DATA-13",
        message: `Required media could not be loaded: ${url}.`,
      });
    }
  });
  return issues;
}
