import { parseContentJson } from "./parser";
import type { ContentResult } from "./types";
import { validateAndPreloadMedia } from "../media/loader";
import { runtimeContentConfig } from "../config/runtime";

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

export async function loadContent(language = getLaunchLanguage()): Promise<ContentResult> {
  if (language !== "english") {
    return {
      content: null,
      issues: [{ code: "CONTENT-LANGUAGE", message: `Language "${language}" is not included in the MVP build.` }],
    };
  }
  const json = await loadLocalText(`./lang/${language}/pick_one.json`);
  const result = parseContentJson(json, runtimeContentConfig());
  if (!result.content || result.issues.length > 0) return result;
  const mediaIssues = await validateAndPreloadMedia(result.content);
  return { ...result, issues: mediaIssues };
}
