import { parseContentJson } from "./parser";
import type { ContentResult } from "./types";
import { validateAndPreloadMedia } from "../media/loader";
import { runtimeContentConfig } from "../config/runtime";
import { parseReactionsJson, reactionFilenames } from "./reactions";

export const getLaunchLanguage = (search = window.location.search): string => {
  const requested = new URLSearchParams(search).get("cr_lang") || "english";
  if (!/^[a-z0-9-]+$/.test(requested)) {
    throw new Error("The cr_lang parameter is invalid.");
  }
  return requested;
};

export function loadLocalText(url: string): Promise<string> {
  if (typeof XMLHttpRequest === "undefined") {
    return Promise.reject(new Error("XMLHttpRequest is unavailable."));
  }
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("GET", url, true);
    request.onload = () => {
      if (request.status === 0 || request.status === 200) {
        resolve(request.responseText);
      } else {
        reject(new Error(`Could not load ${url} (status ${request.status}).`));
      }
    };
    request.onerror = () => reject(new Error(`Could not load ${url}.`));
    request.send();
  });
}

export function loadLocalArrayBuffer(url: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("GET", url, true);
    request.responseType = "arraybuffer";
    request.onload = () => {
      if (request.status === 0 || request.status === 200) resolve(request.response);
      else reject(new Error(`Could not load ${url} (status ${request.status}).`));
    };
    request.onerror = () => reject(new Error(`Could not load ${url}.`));
    request.send();
  });
}

export async function loadContent(language = getLaunchLanguage()): Promise<ContentResult> {
  if (language !== "english") {
    return {
      content: null,
      issues: [{ code: "CONTENT-LANGUAGE", message: `Language "${language}" is not included in the MVP build.` }],
    };
  }
  const [json, reactionsJson] = await Promise.all([
    loadLocalText(`./lang/${language}/pick_one.json`),
    loadLocalText(`./lang/${language}/reactions.json`),
  ]);
  const result = parseContentJson(json, runtimeContentConfig());
  if (!result.content || result.issues.length > 0) return result;
  const reactions = parseReactionsJson(reactionsJson);
  if (!reactions.config || reactions.issues.length > 0) return { ...result, issues: reactions.issues };
  const mediaIssues = await validateAndPreloadMedia(result.content);
  const reactionMedia = [...reactions.config.levels, ...reactions.config.game]
    .flatMap(reactionFilenames)
    .map((filename) => loadLocalArrayBuffer(`./lang/${language}/audios/${filename}`));
  const reactionResults = await Promise.allSettled(reactionMedia);
  reactionResults.forEach((outcome, index) => {
    if (outcome.status === "rejected") {
      const names = [...reactions.config!.levels, ...reactions.config!.game].flatMap(reactionFilenames);
      mediaIssues.push({
        code: "REACTIONS-MEDIA",
        message: `Required reaction audio could not be loaded: ${names[index]}.`,
      });
    }
  });
  result.content.reactions = reactions.config;
  return { ...result, issues: mediaIssues };
}
