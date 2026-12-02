import { useEffect, useState } from "react";
import { loadContent } from "./content/loader";
import type { ContentIssue, Content } from "./content/types";
import { contentFingerprint } from "./game/fingerprint";
import { Game } from "./ui/Game";

const ISSUE_EXPLANATIONS: Record<string, string> = {
  "CONTENT-LANGUAGE": "The requested language pack is not included in this build.",
  "DEV-DATA-01": "The file is not readable JSON or does not contain the required object and trial lists.",
  "DEV-DATA-02": "Identifiers must be unique so the game can distinguish every object and trial.",
  "DEV-DATA-03": "Required object and trial text fields must be non-empty strings.",
  "DEV-DATA-04": "array_size must be a whole-number string from 2 through 6, matching the MVP choice limit.",
  "DEV-DATA-05": "The number of entries in obj_array must exactly match array_size.",
  "DEV-DATA-06": "Every trial target and choice must refer to an object defined in object_list.",
  "DEV-DATA-07": "Each trial must display its target exactly once among the choices.",
  "DEV-DATA-08": "A trial cannot display the same choice object more than once.",
  "DEV-DATA-09": "Every choice must have a unique, valid row and column position.",
  "DEV-DATA-10": "Each MVP set must contain exactly five configured trials.",
  "DEV-DATA-11": "The five guidance targets in a set must be different.",
  "DEV-DATA-12": "Each trial needs enough authored target/foil objects for the six-choice extended pass.",
  "DEV-DATA-13": "Every picture target and choice must have a packaged image.",
  "DEV-DATA-14": "Every audio-guided trial must have a packaged MP3 at its referenced path.",
  "DEV-DATA-15": "Content media paths must be relative and remain inside the packaged application.",
  "REACTIONS-JSON": "The reactions configuration is not valid JSON.",
  "REACTIONS-ROOT": "The reactions configuration must contain level and game reaction lists.",
  "REACTIONS-RULE": "A reaction object is incomplete or malformed.",
  "REACTIONS-ID": "Each reaction needs a unique non-empty ID.",
  "REACTIONS-TYPE": "Reaction flags such as success and play_sound must be booleans.",
  "REACTIONS-SCORE": "A reaction percentage range is invalid.",
  "REACTIONS-ITERATION": "A reaction iteration range is invalid.",
  "REACTIONS-FILES": "A reaction's sound filename fields are inconsistent with play_sound.",
  "REACTIONS-MEDIA": "A configured reaction audio file is missing.",
};

type AppState =
  | { status: "loading" }
  | { status: "content-error"; issues: ContentIssue[] }
  | { status: "ready"; content: Content; fingerprint: string }
  | { status: "runtime-error"; message: string };

export function App() {
  const [state, setState] = useState<AppState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    loadContent()
      .then(async (result) => {
        if (!active) return;
        if (!result.content || result.issues.length > 0) {
          setState({ status: "content-error", issues: result.issues });
          return;
        }
        const fingerprint = await contentFingerprint({
          source: result.content.source,
          runtime: result.content.runtime,
          reactions: result.content.reactions,
        });
        if (active) setState({ status: "ready", content: result.content, fingerprint });
      })
      .catch((error: unknown) => {
        if (active) setState({ status: "runtime-error", message: error instanceof Error ? error.message : "The game could not be loaded." });
      });
    return () => {
      active = false;
    };
  }, []);

  if (state.status === "ready") {
    return <Game content={state.content} fingerprint={state.fingerprint} language="english" />;
  }

  if (state.status === "content-error") {
    const issueGroups = state.issues.reduce<Record<string, number>>((groups, issue) => {
      groups[issue.code] = (groups[issue.code] ?? 0) + 1;
      return groups;
    }, {});

    return (
      <main className="game-shell state-page" role="alert">
        <h1 tabIndex={-1}>This activity could not be loaded</h1>
        <p>The activity's content is incomplete. Please ask a teacher or content administrator for help.</p>
        <section className="validation-summary" aria-labelledby="validation-heading">
          <h2 id="validation-heading">{state.issues.length} content issues found</h2>
          <p>
            The game blocks incomplete content rather than guessing a correct answer or silently repairing a trial.
            {state.issues.some((issue) => issue.code === "DEV-DATA-10") &&
              " The main issue is that the current file is a prototype and does not yet contain five trials for all six sets."}
          </p>
          <ul className="rule-summary">
            {Object.entries(issueGroups).map(([code, count]) => (
              <li key={code}>
                <strong>{code}</strong>
                <span className="rule-count">{count} {count === 1 ? "issue" : "issues"}</span>
                <span>{ISSUE_EXPLANATIONS[code] ?? "The content does not meet this validation rule."}</span>
              </li>
            ))}
          </ul>
        </section>
        <details className="technical-details" open>
          <summary>Exact findings</summary>
          <ol className="error-list">
            {state.issues.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>
                <strong>{issue.code}</strong>
                {issue.location && <span className="error-location"> — {issue.location}</span>}
                <span className="error-message">{issue.message}</span>
              </li>
            ))}
          </ol>
        </details>
      </main>
    );
  }

  if (state.status === "runtime-error") {
    return (
      <main className="game-shell state-page" role="alert">
        <h1 tabIndex={-1}>Something went wrong</h1>
        <p>{state.message}</p>
        <button type="button" className="primary-button" onClick={() => window.location.reload()}>Reload</button>
      </main>
    );
  }

  return (
    <main className="game-shell state-page" aria-busy="true">
      <div className="spinner" aria-hidden="true" />
      <h1>Loading game…</h1>
    </main>
  );
}
