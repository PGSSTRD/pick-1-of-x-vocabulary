# Pick 1 of X - Product Requirements Document

**Document:** PRD
**Version:** 1.0
**Status:** Baseline
**Date:** 2026-11-27

## 1. Purpose

Pick 1 of X is an offline literacy practice game for Curious Reader. A child interprets one guidance stimulus and selects the single matching target from a randomized group of target and foil stimuli.

This PRD is the product-level source of truth for the MVP. It defines the *what* and *why*. Implementation behavior is specified in `DEVSPEC.md`; presentation in `UISPEC.md`; verification in `TESTSPEC.md`.

## 2. Product objective

The product shall help a child:

- connect letter sounds and letter names with written letters;
- connect uppercase and lowercase letter forms;
- connect spoken words with pictures and written words;
- connect pictures with written words;
- demonstrate that knowledge through one unambiguous selection per trial.

The MVP is an assessment-and-practice interaction, not a points, reward, or collection game.

## 3. Users

### 3.1 Primary user: learner

- A child using Curious Reader on an Android or iOS device.
- May have limited connectivity and may be unfamiliar with menus or text instructions.
- Needs large, clear choices, immediate understandable feedback, and no reliance on a teacher to explain the controls.

### 3.2 Secondary user: Curious Learning content producer

- Supplies English JSON content and media.
- Needs deterministic validation errors and a clear distinction between engine code, language data, and language-specific audio.

### 3.3 Delivery user: Curious Learning release operator

- Packages, verifies, promotes, and publishes the engine and language packs.
- Needs an offline-compliant, inspectable build with no runtime network dependency.

## 4. Product goals

| ID | Goal |
| --- | --- |
| PG-01 | Deliver the complete six-set MVP interaction defined by the 2017 specification brief. |
| PG-02 | Run fully offline inside the Curious Reader `file://` WebView. |
| PG-03 | Drive trials from `content/lang/english/pick_one.json`, without hardcoding targets or foil order in components. |
| PG-04 | Reach each set's advancement threshold through a measurable five-trial attempt. |
| PG-05 | Randomize guidance order and choice order without changing trial identity or correctness. |
| PG-06 | Persist enough progress locally to restore an interrupted game. |
| PG-07 | Emit valid Curious Reader event envelopes without making reporting network calls. |
| PG-08 | Make the project reproducible, testable, and releasable from a clean checkout. |

## 5. MVP functional scope

### 5.1 Interaction

| ID | Requirement |
| --- | --- |
| PR-FR-01 | One trial shall present one guidance stimulus. |
| PR-FR-02 | A trial shall present between 2 and 6 choices, inclusive. |
| PR-FR-03 | Exactly one displayed choice shall match the guidance stimulus. Every other displayed choice is a foil. |
| PR-FR-04 | The learner shall make one selection per trial. The response shall be locked until the next trial begins. |
| PR-FR-05 | Guidance stimuli and choice positions shall be randomized as defined by the development specification. |
| PR-FR-06 | The UI shall remain usable without relying on sound for navigation or controls. Gameplay guidance that is intrinsically audio cannot be judged without its media. |

### 5.2 Sets

| Set | Guidance | Correct target |
| --- | --- | --- |
| 1 | Letter sound | Letter |
| 2 | Letter-name pronunciation | Letter |
| 3 | Capital letter | Lowercase letter |
| 4 | Word pronunciation | Picture |
| 5 | Word pronunciation | Written word |
| 6 | Picture | Written word |

| ID | Requirement |
| --- | --- |
| PR-FR-07 | The MVP shall implement Sets 1 through 6 exactly as shown above. |
| PR-FR-08 | Each set attempt shall contain five distinct guidance trials presented in randomized order. |
| PR-FR-09 | The first trial in an easy set attempt shall have 2 choices, the next two 3 choices, and the final two 4 choices. |
| PR-FR-10 | The second pass over Sets 1-3 and Sets 4-6 shall have 4, 5, 5, 6, and 6 choices respectively. |
| PR-FR-11 | An attempt advances when 4 of 5 trials are correct (80%). |
| PR-FR-12 | An attempt below 80% shall repeat the same five guidance identities in a newly randomized order and restart the choice-count sequence. |

### 5.3 Set order

The complete MVP order is:

1. Sets 1, 2, and 3, easy choice-count progression.
2. Sets 1, 2, and 3, extended choice-count progression.
3. Sets 4, 5, and 6, easy choice-count progression.
4. Sets 4, 5, and 6, extended choice-count progression.

Each set is advanced independently only after its own 80% threshold is met.

### 5.4 Completion

| ID | Requirement |
| --- | --- |
| PR-FR-13 | Completion of the final extended Set 6 shall display a completion state. |
| PR-FR-14 | A completed session shall support a deliberate restart. Restarting must not happen as a side effect of reporting or a page refresh. |

## 6. Content requirements

The canonical supplied file is `content/lang/english/pick_one.json`. The application shall not silently repair or overwrite it.

| ID | Requirement |
| --- | --- |
| PR-CR-01 | English is the MVP language. |
| PR-CR-02 | The current `object_list` and `trial_list` structures shall be parsed into indexed runtime data. |
| PR-CR-03 | A release content set shall provide exactly five guidance identities for each of the six sets. |
| PR-CR-04 | Every referenced object shall exist exactly once in the object list. |
| PR-CR-05 | Every trial shall contain one target, at least one foil, no more than six choices, and a unique position for each choice. |
| PR-CR-06 | Picture stimuli shall resolve to packaged SVG, PNG, JPEG, or WebP assets. Missing image references are release-blocking. |
| PR-CR-07 | Audio references shall resolve to packaged local files. The preliminary English inventory is 20 MP3 files stored under `content/lang/english/audios`. |
| PR-CR-08 | The file shall use relative paths only. Content must never name an external CDN or network service. |

### 6.1 Current supplied-content gaps

The supplied JSON is a prototype, not yet a complete release content pack:

- it contains 20 object definitions and 3 trial definitions, not 30 set-guidance definitions;
- `trial 002` requests 9 choices, exceeding the 6-choice MVP maximum;
- `trial 003` names `c` as its target but does not include `c` in `obj_array`;
- the images cover 8 word objects (`bat`, `can`, `cap`, `cat`, `man`, `map`, `mat`, `pan`);
- six listed word objects (`nat`, `nap`, `pat`, `pam`, `bam`, `ban`) do not have corresponding SVG files;
- the 20 preliminary audio files are now present.

These gaps shall be reported by the content validator. They shall not be hidden by generated assets, guessed mappings, or fallback "correct" choices. Completion of production-ready JSON and media is a prerequisite to a release, but not to engine implementation or tests.

### 6.2 Preliminary audio inventory

The initial language-specific audio production scope is 20 MP3 files under `content/lang/english/audios/`:

- Six letter sounds for `a`, `c`, `m`, `n`, `p`, and `t`:
  - `letter-a-sound.mp3`
  - `letter-c-sound.mp3`
  - `letter-m-sound.mp3`
  - `letter-n-sound.mp3`
  - `letter-p-sound.mp3`
  - `letter-t-sound.mp3`
- Six letter-name pronunciations for the same letters:
  - `letter-a-name.mp3`
  - `letter-c-name.mp3`
  - `letter-m-name.mp3`
  - `letter-n-name.mp3`
  - `letter-p-name.mp3`
  - `letter-t-name.mp3`
- Eight word pronunciations for the word objects that currently have drawings:
  - `word-bat.mp3`
  - `word-can.mp3`
  - `word-cap.mp3`
  - `word-cat.mp3`
  - `word-man.mp3`
  - `word-map.mp3`
  - `word-mat.mp3`
  - `word-pan.mp3`

Sets 4 and 5 may reuse the same eight word files if they select the same words. Sounds for `nat`, `nap`, `pat`, `pam`, `bam`, and `ban` are deferred until drawings for those words are supplied. The final five guidance identities for each set remain a content-selection decision.

`letter-c-sound.mp3` contains the selected /k/ sound for the letter `c`, while `letter-c-name.mp3` contains the letter name. This filename pair follows the same convention as every other letter.

## 7. Curious Reader integration

| ID | Requirement |
| --- | --- |
| PR-NFR-01 | The engine shall load from `index.html` through a `file://` URL. |
| PR-NFR-02 | The engine shall make zero required network requests. |
| PR-NFR-03 | The engine shall read `cr_lang` and `cr_user_id` from `window.location.search`. |
| PR-NFR-04 | Reporting shall use the Curious Reader `ReactNativeWebView.postMessage` bridge only. |
| PR-NFR-05 | Local progress shall use `localStorage`; no local network or cloud synchronization is required. |
| PR-NFR-06 | Packaging shall use a two-tier layout: one engine ZIP and one English language ZIP. |
| PR-NFR-07 | Engine, language, and content slugs shall remain immutable once reserved in Curious Reader. |

## 8. Technical constraints

| ID | Requirement |
| --- | --- |
| PR-TC-01 | Production code shall use TypeScript and React. |
| PR-TC-02 | Vite shall provide development and production builds. |
| PR-TC-03 | Vite shall emit relative asset paths compatible with `file://`. |
| PR-TC-04 | The production engine shall include no service worker, source maps, CDN scripts, remote analytics, remote error reporter, feature-flag SDK, or other runtime network dependency. |
| PR-TC-05 | Supported target formats are SVG/PNG/JPEG/WebP for images and MP3/WAV for audio. |

## 9. Accessibility and usability

| ID | Requirement |
| --- | --- |
| PR-UX-01 | Every interactive control shall be keyboard focusable and operable. |
| PR-UX-02 | All meaningfully interactive elements shall have accessible names. |
| PR-UX-03 | Choice controls shall have a minimum 44 by 44 CSS-pixel target. |
| PR-UX-04 | Feedback shall not depend on color alone. |
| PR-UX-05 | Motion shall respect `prefers-reduced-motion`. |
| PR-UX-06 | Images used as choices or guidance shall expose meaningful alternative text. |
| PR-UX-07 | Audio-guidance replay shall remain an explicit control. |

## 10. Success criteria and metrics

### 10.1 Release criteria

- The full 6-set, two-pass MVP sequence is playable.
- Every trial has 2-6 choices and exactly one target.
- All automated functional, accessibility, offline, packaging, and event-contract checks pass.
- The output reaches a playable state within 10 seconds when opened from `file://` with the network offline.
- Zero attempted external network requests and zero JavaScript errors occur in the offline test.
- Production content passes every blocking content-validation rule.
- A human review confirms pedagogy, privacy, architecture, and packaged-asset behavior.

### 10.2 Product metrics

The product shall support measurement of:

- session starts and completions;
- trials answered;
- correct and incorrect selections;
- set-attempt score and maximum score;
- set advancement and retry;
- elapsed session and set-attempt durations in seconds.

No user PII beyond the opaque Curious Reader `cr_user_id` is needed.

## 11. Non-goals

The MVP excludes:

- points, stars, badges, collection mechanics, or other "Better Implementation" features;
- the Great Implementation Set 7 and broader 25-letter expansion;
- multiplayer, leaderboards, teacher dashboards, purchases, or accounts;
- generated speech, speech recognition, or camera/microphone access;
- non-English content;
- online content download, synchronization, analytics, or crash reporting by the game;
- arbitrary correction of incomplete JSON at runtime.

## 12. Dependencies and risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Audio is not yet supplied | Sets 1, 2, 4, and 5 cannot be judged by a child | Keep audio interface testable with mocks; block release until every reference resolves |
| Current JSON violates MVP constraints | Invalid or misleading trial behavior | Fail validation with source locations and do not silently coerce invalid sets |
| Android `file://` loader differs from HTTP | Startup failure | Use XHR for local binary/data loading and test via `file://` offline |
| `ReactNativeWebView` bridge is unavailable in a browser | Console/runtime failure | Treat absence as a supported no-op |
| Random choice order can affect tests | Flaky automated checks | Inject a seeded random-number generator in unit tests |
| Image coverage is incomplete | Missing picture choices | Treat missing picture assets as release-blocking |

## 13. Source precedence

When the documents differ:

1. this PRD controls product scope;
2. `DEVSPEC.md` controls behavior and architecture;
3. `UISPEC.md` controls presentation;
4. `TESTSPEC.md` controls verification.

External source precedence for this project:

1. the explicit MVP portion of `GameSpecBrief`;
2. the supplied `pick_one.json` as the current content instance, subject to validation;
3. `ThirdPartySpec` for Curious Reader compatibility and delivery;
4. `SDAD` for document structure and traceability.

## 14. References

- [SDAD](https://medium.com/@guruduth.banavar/spec-driven-ai-development-engineering-discipline-for-the-ai-coding-era-22a678067b1c)
- [ThirdPartySpec](https://docs.google.com/document/d/1GHSxckarR4x6ERPmKJlM3IL34-3LuplQ/edit#heading=h.xbi1mcqif22u)
- [GameSpecBrief](https://docs.google.com/document/d/18u6JisjhM-WaohM_qO01H7iVIb3aM0SY2PuAo4IXJyA/edit?tab=t.0)

## 15. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-11-27 | Initial baseline derived from SDAD, the MVP-only GameSpecBrief requirements, the supplied English JSON, and the Curious Reader third-party integration specification. |
