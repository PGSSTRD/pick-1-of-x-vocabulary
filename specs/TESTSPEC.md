# Pick 1 of X - Test Specification

**Document:** TESTSPEC
**Version:** 1.0
**Status:** Baseline
**Date:** 2026-11-27

This document defines verification for `PRD.md`, `DEVSPEC.md`, and `UISPEC.md`. Tests derive from those documents; they do not redefine behavior.

## 1. Quality gates

No release candidate is ready until all mandatory gates pass:

1. static validation and type checking;
2. content validation;
3. unit and integration tests;
4. component and accessibility tests;
5. offline E2E and packaging tests;
6. Curious Reader event-contract tests;
7. human pedagogy, privacy, and architecture review;
8. Curious Learning container verification.

A code-complete engine may pass engine gates with fixtures while production content gates remain blocked by the known supplied-content gaps.

## 2. Test environment

Required commands:

```powershell
npm ci
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
npm run audit:offline
npm run package
npm run test:packages
```

Tooling:

- Vitest for TypeScript unit/integration tests;
- React Testing Library for component behavior;
- Playwright for HTTP fixture tests and `file://` build tests;
- an automated accessibility rule set for DOM violations;
- ZIP inspection performed by Node.js scripts rather than undocumented shell assumptions;
- TypeScript strict mode.

The default test suite shall use no network. Any test requiring the Curious Reader CMS is a separate staff-run acceptance suite.

## 3. Traceability matrix

| Requirement IDs | Test cases |
| --- | --- |
| PR-FR-01 through PR-FR-06 | T-UI-001, T-INT-001, T-E2E-001 |
| PR-FR-07 through PR-FR-14 | T-PROG-001 through T-PROG-012 |
| PR-CR-01 through PR-CR-08 | T-CONT-001 through T-CONT-018 |
| PR-UX-01 through PR-UX-07 | T-A11Y-001 through T-A11Y-009 |
| PR-NFR-01 through PR-NFR-07 | T-OFF-001 through T-OFF-012, T-PKG-001 through T-PKG-010 |
| DEV-DATA-01 through DEV-DATA-15 | T-CONT-001 through T-CONT-018 |
| DEV reporting module | T-EVT-001 through T-EVT-012 |
| UI-01 through UI-09 | T-UI-001 through T-UI-020 |

## 4. Fixtures

### 4.1 Canonical fixture set

Create:

- `valid-mvp-content.json`: exactly 5 unique target trials for each of 6 sets, all 2-6 choices possible;
- `single-trial-content.json`: used for component tests;
- `malformed-json.txt`;
- `missing-object.json`;
- `duplicate-object.json`;
- `duplicate-trial.json`;
- `invalid-array-size.json`;
- `length-mismatch.json`;
- `missing-target-in-array.json`;
- `duplicate-choice.json`;
- `duplicate-position.json`;
- `invalid-set-count.json`;
- `invalid-path.json`;
- `missing-image-manifest.json`;
- `missing-audio-manifest.json`.

Image/audio test files shall be valid local fixtures or explicit resolver mocks; tests shall not depend on production assets by accident.

### 4.2 Random fixtures

Use a `SequenceRandomSource` for exact order assertions and a seeded xorshift/LCG source for repeated statistical sanity. Unit tests shall not assert a particular global `Math.random` implementation.

## 5. Content tests

### T-CONT-001 - Valid model normalization

Given a valid fixture with string integer fields:

- parse succeeds;
- IDs remain strings;
- numeric fields become integers;
- positions become integer pairs;
- object/trial indexes are available.

### T-CONT-002 - Root shape

Reject absent, non-object, or non-array `object_list` and `trial_list`.

### T-CONT-003 - Duplicate identity

Reject duplicate `object_id` and duplicate `(level_id, trial_id)`.

### T-CONT-004 - Empty values

Reject empty/whitespace IDs and empty stimuli.

### T-CONT-005 - Array range

Reject array sizes 0, 1, 7, 9, decimal, NaN-like, and malformed numeric strings. Accept 2 through 6.

### T-CONT-006 - Array length

Reject when `obj_array.length` differs from `array_size`.

### T-CONT-007 - Reference integrity

Reject an unknown target or unknown choice object.

### T-CONT-008 - Exactly one target

Reject zero target entries and duplicate target entries.

### T-CONT-009 - Unique choices and positions

Reject repeated object IDs and repeated coordinate pairs.

### T-CONT-010 - Valid positions

Reject negative, decimal, empty, and malformed coordinates. Accept zero-based integer pairs.

### T-CONT-011 - Five-trial set

Reject release content with fewer or more than five trials for any set 001-006.

### T-CONT-012 - Distinct guidance

Reject a set with repeated target IDs among its five guidance identities.

### T-CONT-013 - Extended foil capacity

Reject a release trial identity if the authored choice pool cannot provide the target plus five foils.

### T-CONT-014 - Path safety

Reject absolute `/` paths, URL schemes, `//host`, `..` segments, encoded traversal, and resolved paths outside the build root.

### T-CONT-015 - Image resolution

Resolve each of the eight current supplied SVG names. Report missing picture assets instead of rendering text as an image.

### T-CONT-016 - Audio resolution

Audio-dependent release validation checks every reference before gameplay. A complete fixture passes when:

- it references the 20 preliminary MP3s beneath `content/lang/english/audios/`;
- the six letter sounds are `letter-a-sound.mp3`, `letter-c-sound.mp3`, `letter-m-sound.mp3`, `letter-n-sound.mp3`, `letter-p-sound.mp3`, and `letter-t-sound.mp3`;
- the six letter names are `letter-a-name.mp3`, `letter-c-name.mp3`, `letter-m-name.mp3`, `letter-n-name.mp3`, `letter-p-name.mp3`, and `letter-t-name.mp3`;
- the eight words are `word-bat.mp3`, `word-can.mp3`, `word-cap.mp3`, `word-cat.mp3`, `word-man.mp3`, `word-map.mp3`, `word-mat.mp3`, and `word-pan.mp3`.

The same word MP3 may be reused by Sets 4 and 5. Sounds for `nat`, `nap`, `pat`, `pam`, `bam`, and `ban` are not required before corresponding drawings exist.

Also assert that the current repository inventory contains exactly these 20 preliminary files and no required filename is absent. This inventory assertion is separate from content-reference validation.

### T-CONT-017 - `pick_one.json` diagnostic snapshot

Run validation against the exact supplied file and assert at least:

- 20 object definitions;
- 3 trial definitions;
- diagnostic for `(002, 002)` array size 9;
- diagnostic for `(003, 003)` target `c` absent;
- diagnostics for incomplete six-set coverage;
- no false claim of silent correction.

The fixture snapshot may update when the file intentionally changes, but the update shall require a spec/code review.

### T-CONT-018 - Asset inventory

Assert that `content/assets/images` currently supplies `bat.svg`, `can.svg`, `cap.svg`, `cat.svg`, `man.svg`, `map.svg`, `mat.svg`, and `pan.svg`, and that missing files for `nat`, `nap`, `pat`, `pam`, `bam`, and `ban` are not treated as present.

### T-CONT-019 - Development selected-set preview

With preview configuration selecting Set 001 with one configured trial:

- unrelated missing sets do not block the development preview;
- the selected set remains required and is still fully validated;
- an invalid array size, missing target, duplicate, or missing media in the selected set still blocks;
- the preview sequence contains only the configured pass/set;
- the production parser remains strict and still reports incomplete sets.

## 6. Progression tests

### T-PROG-001 - Easy choice counts

For five positions, assert `[2, 3, 3, 4, 4]`.

### T-PROG-002 - Extended choice counts

For five positions, assert `[4, 5, 5, 6, 6]`.

### T-PROG-003 - Full set/pass sequence

Assert:

```text
001/easy, 002/easy, 003/easy,
001/extended, 002/extended, 003/extended,
004/easy, 005/easy, 006/easy,
004/extended, 005/extended, 006/extended
```

Then assert `complete`.

### T-PROG-004 - Advance at 4/5

At `correctCount = 4`, advance to the next pass entry.

### T-PROG-005 - Advance at 5/5

At `correctCount = 5`, advance.

### T-PROG-006 - Retry below 4/5

At 0, 1, 2, or 3 correct, retain the set/pass and identities, increment attempt number, and reset score/index.

### T-PROG-007 - Exactly one answer

A duplicate select action while in feedback is ignored and emits no score/event change.

### T-PROG-008 - Correctness invariant

Selection equals target exactly and no other choice can score correct.

### T-PROG-009 - Foil count and target inclusion

For 2, 3, 4, 5, and 6 choices, assert exactly one target and all other choices are unique foils.

### T-PROG-010 - Randomized trial order

Two attempt initializations using different random sequences differ in trial order. The member set remains identical.

### T-PROG-011 - Randomized choices

Given a permutation sequence, displayed identities follow the shuffled order and positions remain sorted row/column.

### T-PROG-012 - Non-displayed selection

Reject attempts to select an object not in `displayedChoices`.

### T-PROG-013 - Completion persistence

After final set, completion survives reload until an explicit Start again action.

## 7. Persistence tests

### T-PERSIST-001

Save after an answer, reload, and assert the same next trial/set/pass and score.

### T-PERSIST-002

Corrupt JSON, unsupported schema, invalid content fingerprint, impossible pass index, and impossible trial index are discarded safely.

### T-PERSIST-003

Throw from `localStorage.getItem`, `setItem`, and `removeItem` independently. Gameplay continues in memory and remains event-safe.

### T-PERSIST-004

`cr_user_id` never appears in the saved object or storage keys.

## 8. Component and UI tests

### T-UI-001 - Loading

The initial `Loading game…` state precedes ready state and has no choices.

### T-UI-002 - Guidance forms

Render and verify letter, word, picture, and audio guidance. The audio controls never display the audio target text for a sound-only trial.

### T-UI-003 - Choice counts

Render valid 2, 3, 4, 5, and 6-choice fixtures. Assert no duplicated or missing button.

### T-UI-004 - Correct feedback

Click target; selected button gets textual/icon correct state; second click is ignored; polite announcement is emitted.

### T-UI-005 - Incorrect feedback

Click foil; both selected foil and correct target are separately identified with text and icon semantics.

### T-UI-006 - Set pass

Advance after 4/5 and show the next Set/pass state.

### T-UI-007 - Set retry

Below 4/5, show score and explicit Try again; do not silently restart.

### T-UI-008 - Completion

Final transition shows completion and exactly one Start again action.

### T-UI-009 - Content error

Malformed or invalid content reaches UI-08 and renders zero answer buttons.

### T-UI-010 - Runtime error

Inject an invariant exception and assert a visible Reload control.

### T-UI-011 - Reporting isolation

Throw from `postMessage`; the trial remains in the expected state, then advances normally.

### T-UI-012 - No points

No points, stars, badges, leaderboard, or collection UI exists in MVP.

### T-UI-013 - Image semantics

Picture buttons/guidance expose a useful accessible name, not the asset path.

### T-UI-014 - Reduced motion

With `prefers-reduced-motion: reduce`, no translate/scale animation runs.

### T-UI-015 - Responsive overflow

At 320 px, 768 px, and a short landscape viewport, assert no horizontal overflow and visible controls for 2 and 6 choices.

### T-UI-016 - Timers

Use fake timers to verify 600/900/800 ms display behavior and no premature score transition.

### T-UI-017 - Audio autoplay blocked

Reject the mocked autoplay promise. Keep trial active and replay control usable.

### T-UI-018 - Focus after transition

Assert focus lands on audio control/guidance in a new trial, feedback/status after selection as specified, and heading on error/completion.

### T-UI-019 - Native keyboard activation

Enter and Space activate each focused native button exactly once.

### T-UI-020 - Status semantics

Feedback has a polite live region; error is not mislabeled as routine trial feedback.

## 9. Accessibility tests

### T-A11Y-001

Automated rules report no serious/critical violations on loading, awaiting, feedback, completion, and error states.

### T-A11Y-002

Every interactive element has an accessible name and role.

### T-A11Y-003

Keyboard-only sequence completes a trial with no trap.

### T-A11Y-004

Focus ring is rendered for every button.

### T-A11Y-005

Automated target-box checks show at least 44 by 44 CSS pixels.

### T-A11Y-006

Correct/incorrect distinctions include icon/text and are not color-only.

### T-A11Y-007

Contrast checker passes WCAG AA thresholds for regular and large text in normal, hover, focus, selected, correct, and incorrect states.

### T-A11Y-008

Automated check confirms no duplicate accessible names that make image-choice identification ambiguous.

### T-A11Y-009

Manual screen-reader smoke test verifies set/trial progress, guidance, choice labels, result, retry, and completion.

## 10. Offline and build tests

### T-OFF-001 - `file://` startup

Open `dist/index.html?cr_lang=english` directly in Chromium with browser context offline. Assert playable state/error within 10 seconds.

### T-OFF-002 - Zero external requests

Capture all attempted requests. Allow only `file:`/`data:`/`blob:`/`about:`. Assert zero network schemes.

### T-OFF-003 - Relative output

Inspect HTML, CSS, and JS. No root-relative `src="/`, `href="/`, `url(/`, or constructed `origin + path` dependency exists.

### T-OFF-004 - XHR loader on file

Assert `XMLHttpRequest` is chosen for `file:` JSON/audio/binary loads and `fetch` is never called for a `file:` URL.

### T-OFF-005 - Cache API

Throw if `caches.open` is called under `file:`.

### T-OFF-006 - Service worker

No registration code or service-worker runtime exists in standalone output.

### T-OFF-007 - Source maps

No `.map` output or map references exist.

### T-OFF-008 - Forbidden modules

No GTM, feature-flag, Sentry/crash reporter, Firebase dynamic config, WebSocket/EventSource reporting, analytics, or remote error dependencies are bundled for standalone.

### T-OFF-009 - Preload resilience

Reject one optional preload in `Promise.allSettled`; the UI must reach either a controlled media error or valid silent-audio behavior, not hang.

### T-OFF-010 - Local storage

Save and reload a valid partial attempt from `file://`.

### T-OFF-011 - Plain browser bridge

Open in HTTP and `file://` without `ReactNativeWebView`; no bridge exception or postMessage attempt.

### T-OFF-012 - Console

No uncaught exception or error-level console message occurs in a valid offline run.

## 11. Event bridge tests

### T-EVT-001 - Transport

Post exactly one JSON string in this outer form:

```json
{
  "type": "cr_event",
  "payload": {}
}
```

### T-EVT-002 - Exact envelope fields

For every payload, assert `payload_id`, `cr_user_id`, `sub_app_id`, `payload_version`, `collection`, `timestamp`, and `data`; `options` is absent or `{}` only where allowed.

### T-EVT-003 - UUID freshness

Payload IDs are valid UUID v4 and differ for each event. Mock repetition and assert distinct regenerated payloads.

### T-EVT-004 - Opaque user

`cr_user_id` matches the URL query exactly when present and is `""` when absent. No generated replacement exists.

### T-EVT-005 - Stable identity

`sub_app_id` is lower-case, configured once, and unchanged across event types.

### T-EVT-006 - Timestamp

Timestamp is an ISO-8601 UTC value ending in `Z`.

### T-EVT-007 - Allowlisted collections

Only `user_sessions_data` (MVP events) is emitted. `summary_data` remains unsupported unless a future spec explicitly adds it.

### T-EVT-008 - Score consistency

Any event containing `score` also contains matching integer `max_score`.

### T-EVT-009 - Sizes

Each serialized bridge message is below 16 KB and always below the 64 KB hard limit.

### T-EVT-010 - Event count

One selection yields one `trial_answered`; five selections yield one `set_attempt_completed`; a reload does not duplicate the saved response.

### T-EVT-011 - Fire and forget

Bridge call is synchronous fire-and-forget. No promise, queue, retry, network, or gameplay wait is introduced.

### T-EVT-012 - Failure isolation

A missing or throwing `postMessage` is swallowed at the reporting boundary and cannot change correctness, score, or transition.

## 12. Packaging tests

### T-PKG-001 - Layout

Package exactly two release ZIPs: engine and English language.

### T-PKG-002 - Engine root

Engine `index.html` is at ZIP root, not beneath a wrapper directory.

### T-PKG-003 - Tier separation

Engine ZIP contains no `lang/`; language ZIP contains only `lang/english/...`.

### T-PKG-004 - Merge cleanly

Extracting engine and language ZIPs into one test directory produces no path collision.

### T-PKG-005 - Complete pack

Resolve every HTML/CSS/JS/JSON/media path in the extracted package to a file.

### T-PKG-006 - Image format

All PNG icon fixtures/images have a PNG file signature and identify as true PNG; SVG declarations parse as XML.

### T-PKG-007 - Language data/audio

Every preliminary audio file is sourced from `content/lang/english/audios/`, copied to `lang/english/audios/` in the language ZIP, and exists at every path referenced by the language data.

### T-PKG-008 - Relative manifest

No absolute CDN or network URL exists in emitted JSON, JS, CSS, or HTML.

### T-PKG-009 - Package size

Each ZIP is no larger than 200 MB.

### T-PKG-010 - Extracted E2E

Open the merged extraction from `file://`, with DevTools network offline, and complete a fixture-driven 5-trial set.

## 13. Manual acceptance protocol

### 13.1 Product/pedagogy

A human reviewer shall:

1. confirm each of the six guidance/target mappings;
2. confirm each foil is plausible and not another correct answer;
3. confirm 2/3/3/4/4 and 4/5/5/6/6 sequences;
4. complete a 4/5 pass and a below-80% retry;
5. verify repeat attempts use the same five guidance identities;
6. confirm no points/stars/Set 7 appear.

### 13.2 Accessibility

On a supported keyboard/browser:

- complete a trial without pointer;
- confirm focus remains visible;
- operate audio replay without pointer;
- listen to feedback with a screen reader;
- confirm a target is understandable by text/alt name;
- enable reduced motion and verify removal of motion.

### 13.3 Curious Reader in-container

With Curious Learning:

- install a development engine and English language ZIP;
- launch with `cr_lang=english` and container user ID;
- verify no `NETGUARD_BLOCK` entries;
- verify bridge events in diagnostic logs;
- replay the same payload ID and confirm only one stored record;
- create an event in airplane mode and confirm later sync;
- verify promotion and staff Publish are separate release actions.

## 14. Defect classification

| Severity | Definition | Example |
| --- | --- | --- |
| Blocker | Game cannot load, invalid target can score, network is required, or package cannot install | Missing target treated as correct |
| Critical | Progress/mastery/event correctness is wrong | 3/5 advances |
| Major | A supported input, accessibility need, or offline device behavior fails | Six choices overlap at 320 px |
| Minor | Cosmetic issue with no behavior/accessibility effect | Non-critical spacing inconsistency |

All Blocker and Critical defects block release. Major defects block release unless explicitly waived by the product owner and Curious Learning release operator.

## 15. Coverage and completion criteria

- 100% of DEV-DATA rules have a focused positive or negative test.
- 100% of reducer transitions and guards are covered.
- 100% of reporting contract fields and failure cases are covered.
- No known unsupported requirement is marked as passing.
- Exact supplied-content violations are covered and visible until intentionally fixed.
- All UI states are exercised in component or E2E tests.
- Human review sign-off is recorded outside the repository with release artifacts.

## 16. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-11-27 | Initial test plan and acceptance matrix for the MVP, offline Curious Reader packaging, supplied-content diagnostics, and future audio boundary. |
