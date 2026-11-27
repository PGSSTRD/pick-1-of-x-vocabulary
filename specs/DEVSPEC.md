# Pick 1 of X - Development Specification

**Document:** DEVSPEC
**Version:** 1.0
**Status:** Baseline
**Date:** 2026-11-27

This specification is the source of truth for system behavior and implementation. It satisfies the goals in `PRD.md`. UI behavior is delegated to `UISPEC.md`; validation is delegated to `TESTSPEC.md`.

## Part I - Functional Requirements

## 1. System overview

Pick 1 of X is a client-only TypeScript/React game built with Vite. It loads one language JSON file, validates it, selects a trial sequence, renders a guidance stimulus and a randomized choice grid, records one response per trial, applies the 80% mastery rule, persists progress, and reports milestones through the Curious Reader bridge.

No backend, authentication service, remote telemetry, or online asset service is part of the game.

## 2. Normative runtime model

### 2.1 Set definitions

| Set ID | Guidance kind | Choice kind | Guidance resolution |
| --- | --- | --- | --- |
| `001` | letter sound | letter | `letter-*-sound.mp3` |
| `002` | letter name | letter | `letter-*-name.mp3` |
| `003` | capital letter image | lowercase letter | Visual uppercase transformation of the configured letter token |
| `004` | word pronunciation | picture | `word-*.mp3` |
| `005` | word pronunciation | written word | Reuse `word-*.mp3` |
| `006` | picture | written word | Packaged image |

The six set IDs are part of the application contract. `level_id` selects one set definition. `trial_id` identifies a guidance trial within that set and need not be globally unique, though the combination `(level_id, trial_id)` shall be unique.

### 2.2 Pass sequence

```text
001-easy -> 002-easy -> 003-easy
-> 001-extended -> 002-extended -> 003-extended
-> 004-easy -> 005-easy -> 006-easy
-> 004-extended -> 005-extended -> 006-extended
-> complete
```

Easy choice counts by answer index are `[2, 3, 3, 4, 4]`.

Extended choice counts are `[4, 5, 5, 6, 6]`.

### 2.3 Attempt lifecycle

An attempt contains five trials from one set and one pass (`easy` or `extended`).

1. Retrieve the five configured trials for the set.
2. Shuffle trial identities.
3. For each shuffled identity, assign the choice count for that answer index.
4. Select exactly one target and `choiceCount - 1` configured foils.
5. Shuffle choices.
6. Await one selection.
7. Lock the response and record correctness.
8. Advance after the UI feedback interval.
9. At trial five, compute `score / 5`.
10. If `score >= 4`, advance to the next set/pass.
11. Otherwise repeat the same five guidance identities with a new trial order and choice order.

The five guidance identities remain stable between retries. Trial and foil order do not.

## 3. Authoritative data schema

The supplied `pick_one.json` has:

```ts
interface RawContent {
  object_list: Array<{
    object_id: string;
    stimulus: string;
  }>;
  trial_list: Array<{
    trial_id: string;
    level_id: string;
    array_size: string;
    target_id: string;
    obj_array: Array<{
      pos: [string, string];
      obj_id: string;
    }>;
  }>;
}
```

At the normalization boundary:

```ts
type SetId = "001" | "002" | "003" | "004" | "005" | "006";

interface ContentObject {
  id: string;
  stimulus: string;
}

interface TrialChoice {
  row: number;
  column: number;
  objectId: string;
}

interface Trial {
  id: string;
  setId: SetId;
  declaredArraySize: number;
  targetId: string;
  choices: TrialChoice[];
}

interface Content {
  objectsById: ReadonlyMap<string, ContentObject>;
  trialsBySetId: ReadonlyMap<SetId, readonly Trial[]>;
}
```

String integers in the supplied JSON shall be parsed only when they contain an integer token. No numeric strings shall remain in runtime models.

### 3.1 Content validation

The parser shall perform all validation before gameplay begins.

Blocking file rules:

| ID | Rule |
| --- | --- |
| DEV-DATA-01 | JSON parses to an object with `object_list` and `trial_list` arrays. |
| DEV-DATA-02 | Every `object_id` and combination of `level_id`/`trial_id` is unique. |
| DEV-DATA-03 | Required IDs and stimuli are non-empty strings. |
| DEV-DATA-04 | `array_size` is an integer from 2 through 6, inclusive. |
| DEV-DATA-05 | `obj_array.length` equals `array_size`. |
| DEV-DATA-06 | Every referenced `obj_id` and `target_id` exists in `object_list`. |
| DEV-DATA-07 | Exactly one choice has `obj_id === target_id`. |
| DEV-DATA-08 | Choice object IDs within a trial are unique. |
| DEV-DATA-09 | Positions are non-negative integer pairs and no position is repeated within a trial. |
| DEV-DATA-10 | A release has exactly five trials for every `level_id` 001-006. |
| DEV-DATA-11 | A release set's five target IDs are unique. |
| DEV-DATA-12 | A release has enough configured foils to render 6 choices for every identity used in an extended pass. |

Media resolution adds these blocking release rules:

| ID | Rule |
| --- | --- |
| DEV-DATA-13 | Every picture reference resolves to a packaged local image. |
| DEV-DATA-14 | Every letter-sound, letter-name, and word-audio reference resolves to a local MP3 under `content/lang/english/audios/`. |
| DEV-DATA-15 | Every path is relative, stays beneath the engine root, and contains no URL scheme or `//` authority. |

### 3.2 Current-content handling

The validator must report:

- trial `(002, 002)` has `array_size = 9`, which violates DEV-DATA-04/05;
- trial `(003, 003)` has target `c`, which is absent from its `obj_array`, violating DEV-DATA-07;
- sets 004-006 are missing;
- sets 001-003 do not have five trials;
- images for `nat`, `nap`, `pat`, `pam`, `bam`, and `ban` are missing when those IDs are used as picture stimuli;
- all 20 preliminary English MP3 files are present; they are not yet referenced by `pick_one.json`.

Production/release builds shall fail when blocking validation errors exist. A development-only static analysis view may display the validation report and individually valid records for implementation testing. It shall not silently launch a corrected set.

## 4. Trial construction and randomization

### 4.1 Randomness abstraction

Inject a `RandomSource`:

```ts
type RandomSource = () => number;
```

`randomInt(maxExclusive)` uses exactly one valid random value in `[0, 1)`. Production may use a cryptographically strong source, but gameplay only requires uniform-enough Fisher-Yates ordering. Tests shall use a seeded or predetermined source.

### 4.2 Trial order

The trial list shall be shuffled once at the start of every attempt. A retry shall reshuffle.

### 4.3 Foil and position selection

The current JSON lists choice objects and positions together. Runtime behavior shall separate them:

1. Copy `trial.choices`.
2. Select the target identity.
3. Randomly select the required foils from the remaining identities.
4. Sort the trial's available `pos` values by row, then column.
5. Shuffle only the selected object identities.
6. Pair shuffled identities with the sorted position slots.

This preserves an authored grid shape while ensuring the target/foil order is random. It also avoids hardcoding the displayed order from `obj_array`.

If a trial has more authored choices than the pass requires, select foils uniformly from those choices. If it has fewer than required, fail the trial-construction invariant and show a controlled content error.

### 4.4 Completion and retry

Correctness is `(selectedObjectId === targetId)`.

A set attempt passes with `correctCount >= 4`. A fractional or floating-point threshold shall not be used.

## 5. Module requirements

### 5.1 `content`

**Goal:** Parse and validate language content without importing media over the network.

Tasks:

- load `./lang/<cr_lang>/pick_one.json`;
- parse with XHR on `file://` and XHR or the same adapter on HTTP;
- reject unsupported language names/path traversal;
- normalize fields;
- index objects and trials;
- preload referenced image/audio metadata with `Promise.allSettled`;
- return either a valid model or a structured `ContentError` list.

Exit criterion: valid fixtures produce the normalized model; every rule in section 3 has a focused test.

### 5.2 `media`

**Goal:** Resolve and load relative media from `file://`.

Tasks:

- resolve object/image paths from `assets/images/<object-id>.svg`, with support for future explicit image paths;
- resolve future audio from `lang/<langCode>/audios/`;
- use XHR with `responseType = "arraybuffer"` for binaries under `file://`;
- never call `fetch` or Cache Storage for local `file://` assets;
- preload with `Promise.allSettled`;
- turn undecodable audio into a one-frame silent fallback for resilience, while retaining a diagnostic;
- never let a reporting failure become a media failure.

Exit criterion: offline tests load local JSON, SVG, and mock audio without console errors or external requests.

### 5.3 `progression`

**Goal:** Own trial sequence and mastery behavior independently from React.

Tasks:

- expose pure reducers or pure functions for start, select, next, retry, and complete;
- create the required easy/extended pass order;
- enforce one answer per trial;
- preserve target, score, attempts, elapsed time, and pass index;
- support seeded randomness;
- reject selection of a non-displayed object.

Exit criterion: deterministic unit tests cover all transitions and both pass thresholds.

### 5.4 `persistence`

**Goal:** Restore safe interrupted progress.

Storage key:

```text
pick-1-of-x:v1:english
```

Stored value:

```ts
interface SavedProgress {
  schemaVersion: 1;
  contentFingerprint: string;
  passIndex: number;
  setId: SetId;
  attemptTrialOrder: string[];
  answerIndex: number;
  correctCount: number;
  savedAt: string;
}
```

Tasks:

- save after a trial response and set transition;
- validate stored structure before use;
- discard progress if schema/content fingerprint or set sequence is incompatible;
- surface storage denial as non-fatal (game continues in memory);
- clear saved progress only on deliberate restart or successful completion.

Exit criterion: reload restores the same logical next trial; corrupt data and blocked storage never crash the app.

### 5.5 `reporting`

**Goal:** Emit the Curious Reader event contract without coupling reporting to gameplay.

Tasks:

- read `cr_user_id` once from the launch query; use `""` when absent;
- no-op in a normal browser;
- generate a fresh UUID v4 for each envelope;
- serialize one message under 64 KB;
- include the exact allowed top-level fields;
- wrap bridge calls in `try/catch`;
- never retry, queue, batch, await, or perform network I/O.

Event catalog:

| `data.type` | Collection | When emitted | Required fields beyond `type`, `lang` |
| --- | --- | --- | --- |
| `session_started` | `user_sessions_data` | Once per page session after valid content load | none |
| `trial_answered` | `user_sessions_data` | Once after a selection | `level_id`, `trial_id`, `pass`, `is_correct`, `choice_count` |
| `set_attempt_completed` | `user_sessions_data` | After trial five | `level_id`, `pass`, `score`, `max_score`, `advanced`, `duration_seconds` |
| `session_completed` | `user_sessions_data` | Once on final completion | `duration_seconds` |

`sub_app_id` is a deployment value that must be agreed with Curious Learning and shall be the same for all releases. `payload_version` is `1`; `collection` is limited to the documented allowlist.

Exit criterion: every event is exact, under 64 KB, and a plain browser emits zero bridge messages.

### 5.6 `ui`

**Goal:** Render the state machine defined by `UISPEC.md`.

Tasks:

- display loading, playable, feedback, retry-transition, complete, and content-error states;
- use semantic buttons for choices and audio controls;
- avoid focus loss at trial transitions;
- support 2 through 6 choices without clipping or overlap;
- respect reduced motion.

Exit criterion: UI contract tests and browser end-to-end tests pass.

## 6. State model

```ts
type GameStatus =
  | "loading"
  | "ready"
  | "awaiting-choice"
  | "feedback"
  | "set-transition"
  | "complete"
  | "content-error"
  | "runtime-error";

interface GameState {
  status: GameStatus;
  passIndex: number;
  setId: SetId | null;
  pass: "easy" | "extended" | null;
  attemptNumber: number;
  trialOrder: string[];
  trialIndex: number;
  displayedChoices: string[];
  correctCount: number;
  selectedObjectId: string | null;
  errors: readonly GameError[];
}
```

Only the reducer may transition from `awaiting-choice` to `feedback`. A second click while in `feedback` is a no-op and emits no second event.

## 7. Runtime and configuration

### 7.1 Launch parameters

| Parameter | Required in Curious Reader | Behavior |
| --- | --- | --- |
| `cr_lang` | Yes | Select language directory. Defaults to `english` only for developer HTTP preview when absent. |
| `cr_user_id` | Container-provided | Opaque reporting value; never generated or persisted by the game. |
| `cr_book` | No | Layout A shall ignore it. |

Accepted language identifiers shall be lower-case, hyphen-safe path segments. The MVP build supports `english` only and fails clearly for another language.

### 7.2 Development preview configuration

Production builds always use strict MVP validation. A Vite development build may opt into a selected-set preview through `.env.development`:

```dotenv
VITE_CONTENT_PREVIEW=true
VITE_PREVIEW_SETS=001
VITE_PREVIEW_TRIALS_PER_SET=1
VITE_PREVIEW_PASSES=easy
VITE_PREVIEW_EASY_CHOICES=2
VITE_PREVIEW_EXTENDED_CHOICES=4
```

Rules:

- preview is available only under `import.meta.env.DEV`;
- configured set IDs must be 001-006;
- missing or invalid trials remain errors within selected sets;
- unrelated sets are excluded from validation and media preload;
- configured passes and choice counts drive the shortened progression;
- the UI always identifies the state as a development preview;
- production build, offline audit, and ZIP packaging use strict five-trial/six-set validation.

This mode supports iterative content/UI preview but cannot be used to create a release package around incomplete content.

### 7.3 Vite

- Set `base: "./"`.
- Keep `index.html` at the build output root.
- Disable source maps in the standalone build.
- Copy `assets/images` into the engine output.
- Copy `lang/english/pick_one.json` into the English language-pack output.
- Future audio is copied only into `lang/english/audios/`.
- Do not embed remote `<script>`, stylesheet, font, analytics, or manifest dependencies.

## 8. Repository structure

```text
/
  content/
    assets/
      images/
      icons/
    lang/
      english/
        pick_one.json
        audios/
    licenses.json
  src/
    app/
      App.tsx
    content/
      parser.ts
      validator.ts
      loader.ts
      types.ts
    game/
      progression.ts
      random.ts
      state.ts
      persistence.ts
    media/
      resolver.ts
      loader.ts
      audio.ts
    reporting/
      events.ts
      uuid.ts
    ui/
      ChoiceGrid.tsx
      Guidance.tsx
      Feedback.tsx
      ErrorState.tsx
  tests/
    unit/
    integration/
    e2e/
    fixtures/
  scripts/
    build-engine.ps1
    build-language-pack.ps1
    audit-build.mjs
  dist/
  release/
    <engine>-core.zip
    <engine>-lang-english.zip
  specs/
    PRD.md
    DEVSPEC.md
    UISPEC.md
    TESTSPEC.md
  package.json
  vite.config.ts
  tsconfig.json
```

### 8.1 Artifact lifecycle

| Path | Lifecycle |
| --- | --- |
| `src/`, `content/`, `tests/`, `scripts/`, `specs/` | Versioned |
| `node_modules/`, `dist/`, `release/`, reports | Ephemeral/regenerable and gitignored |
| CMS credentials/tokens, uploaded ZIP history | Durable, external, never committed |

## 9. Environment and clean-machine runbook

1. Install a supported Node.js LTS release.
2. Run `npm ci`.
3. Run `npm run typecheck`.
4. Run `npm run test`.
5. Run `npm run build`.
6. Run `npm run test:e2e`.
7. Run `npm run audit:offline`.
8. Run `npm run package`.
9. Run `npm run test:packages`.

Required package roles:

- React and React DOM;
- Vite and the React TypeScript integration;
- Vitest and React Testing Library for unit/component tests;
- Playwright for file-protocol and E2E browser tests;
- an accessibility assertion package for browser/component checks.

## 10. Offline compatibility

### 10.1 Mandatory behavior

- Do not call `window.location.origin` to build asset URLs.
- All HTML/CSS/JSON asset references shall be relative.
- No code may register a service worker.
- No code may access Cache Storage on `file:`.
- Do not use `fetch` to load local data/binaries on `file:`.
- `index.html` shall already contain a `<div id="root">` before the module runs.
- Standalone output shall contain no `.map` files.
- Startup and loading-screen dismissal shall not wait on network availability.
- Preloading shall use `Promise.allSettled`.
- Missing audio may use a silent one-frame fallback only after producing an actionable diagnostic; missing required release content still fails the release validation.

### 10.2 Error handling

Errors shall be classified:

| Class | Example | User behavior | Reporting |
| --- | --- | --- | --- |
| content | malformed JSON, unresolved target, missing set | Content-error state | No fabricated event |
| media | decode failure | Diagnostic plus one-frame audio fallback where safe | Do not report a false gameplay result |
| storage | `localStorage` blocked | Continue in memory | No crash |
| runtime | unexpected invariant violation | Runtime-error state, no background advancement | Console diagnostic |
| reporting | bridge throws | Gameplay continues unchanged | Silent outside gameplay state |

No broad catch may convert an invalid build into a playable success state. A catch at the UI boundary shall show or log the underlying category and message.

## Part II - Non-Functional Requirements

## 11. Performance and compatibility

| ID | Requirement |
| --- | --- |
| DEV-NFR-01 | The built page shall become playable or show a complete content error within 10 seconds from local storage offline. |
| DEV-NFR-02 | Choice selection shall update the UI within 100 ms on the target low-end WebView test device. |
| DEV-NFR-03 | Each message posted to the bridge shall be far below 64 KB; 16 KB is the preferred maximum. |
| DEV-NFR-04 | The engine shall support a 2-by-3 CSS grid without horizontal scrolling at 320 CSS pixels. |
| DEV-NFR-05 | No external network request is permitted. |

## 12. Privacy and security

- Do not collect names, email, free text, IP addresses, device identifiers, photos, or precise location.
- Treat `cr_user_id` as opaque and transmit it only inside valid Curious Reader events.
- Never log `cr_user_id` into local console output or persist it in browser storage.
- Avoid `innerHTML`; React must render content.
- Reject unsafe language path values.
- Do not execute data from JSON.
- Do not include CMS tokens, credentials, analytics keys, or environment secrets in builds.

## 13. Packaging

This product uses Curious Reader **Layout A** (engine + language) because there is no shared optional core-content unit.

| Tier | Filename | Allowed contents |
| --- | --- | --- |
| Engine | `<engine>-core.zip` | `index.html` at ZIP root, JS/CSS, shared images/icons/fonts |
| English language | `<engine>-lang-english.zip` | only `lang/english/pick_one.json` and future `lang/english/audios/...` |

Packaging rules:

- no wrapping top-level directory inside either ZIP;
- engine ZIP shall not contain `lang/`;
- extracting the engine and language ZIPs into the same directory shall produce no overwrite;
- no `.map` files;
- all files referenced by HTML/CSS/JSON shall be present;
- tile icon is a true PNG and is uploaded separately, not stored in either ZIP;
- 200 MB maximum per upload.

`<engine>` and `sub_app_id` require agreement with Curious Learning. They are not to be invented or changed during a release.

## Part III - Implementation Guide

## 14. Milestones

### Milestone 1 - Foundation

Deliver React/TypeScript/Vite scaffold, relative build, data types, parser, current-content diagnostic, and unit test harness.

Exit: build opens from `file://`; no network request; tests identify all known JSON gaps.

### Milestone 2 - Deterministic game engine

Deliver progression, randomization, content-independent state reducer, persistence, and fixtures for all six sets.

Exit: every progression requirement passes unit tests.

### Milestone 3 - UI

Deliver guidance, 2-6 choice grid, feedback, retry, completion, responsive behavior, keyboard support, and reduced-motion handling.

Exit: component and Playwright checks from `UISPEC.md` pass.

### Milestone 4 - Media and container bridge

Deliver SVG/image loading, future audio adapter, XHR `file://` loader, event bridge, and packaging.

Exit: mock audio, bridge tests, and offline package tests pass.

### Milestone 5 - Release content

Replace or supplement the supplied prototype trials with valid five-trial data for all six sets and add all required audio/images.

Exit: no content validation errors; full human and container acceptance pass.

## 15. Open questions

No unknown shall be resolved implicitly in code. The following questions block the indicated work.

| Question | Blocks | Owner/action |
| --- | --- | --- |
| What immutable engine slug should Curious Reader reserve? | Packaging/upload | Curious Learning |
| What stable `sub_app_id` should analytics use? | Event release | Curious Learning data team |
| What are the final 5 guidance identities for each of the 6 sets? | Production content | Content owner |
| Which five guidance identities shall each set use? | Production trial content | Content owner; the preliminary audio inventory is larger than the required five-per-set selection |

## Part IV - Appendices

## 16. Resolved decisions

| Date | Decision | Rationale |
| --- | --- | --- |
| 2026-11-27 | Use TypeScript, React, and Vite. | Explicit project instruction; Vite can emit relative assets. |
| 2026-11-27 | Use Curious Reader Layout A. | The product is a single engine plus English language content and has no shared core tier. |
| 2026-11-27 | Exclude Better and Great Implementation. | The requested scope is GameSpecBrief MVP only. |
| 2026-11-27 | Treat the supplied JSON as source data, not a valid release pack. | It contains only three trials and violates array size and target-membership constraints. |
| 2026-11-27 | Do not synthesize sounds or substitute remote speech. | Audio will be added later by the product owner. |
| 2026-11-27 | Store 20 preliminary MP3s under `content/lang/english/audios/`: 6 letter sounds, 6 letter names, and 8 words with existing drawings. | Explicit content-owner decision; filenames and scope are recorded in `PRD.md` section 6.2. |
| 2026-11-27 | Map letter `c` to `letter-c-sound.mp3` and `letter-c-name.mp3`. | Consistent with the identity-based letter filename convention. |
| 2026-11-27 | Select foils from authored candidates but shuffle guidance and final choices. | Preserves pedagogical candidates while satisfying explicit random-order requirements. |
| 2026-11-27 | Require a 4/5 integer threshold. | Exactly represents 80% of five trials. |

## 17. Out of scope

See `PRD.md` section 11. Engine-specific upload credentials, upload-server configuration, and the staff-only Publish action are operational dependencies, not application code.

## 18. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-11-27 | Initial baseline. |

## 19. Lessons log

Record implementation discoveries as dated entries. At each major version transition, promote active lessons into the main specification and remove or archive resolved entries.

- 2026-11-27: The supplied prototype JSON has three trials, an invalid 9-choice trial, and a target absent from one trial. Specs therefore distinguish engine readiness from production-content readiness.
- 2026-11-27: The available eight SVGs cover only part of the listed word vocabulary; missing assets must not be hidden by text fallbacks.
