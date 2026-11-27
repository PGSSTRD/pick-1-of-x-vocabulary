# Pick 1 of X - User Interface Specification

**Document:** UISPEC
**Version:** 1.0
**Status:** Baseline
**Date:** 2026-11-27

This document specifies every MVP user-facing surface and presentation state. Behavioral authority remains `DEVSPEC.md`. Tests are defined in `TESTSPEC.md`.

## 1. Product surface

The MVP has one full-screen game surface. It does not add menus, accounts, points, stars, maps, collections, ads, or online links.

The persistent visual hierarchy is:

1. compact session/progress header;
2. centered guidance region;
3. responsive choice region;
4. transient feedback/status message.

## 2. Visual design tokens

Values are derived from the supplied SVG palette, but are implementation tokens rather than a requirement to recolor source artwork.

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#14213d` | primary text, outlines, focus fallback |
| `--canvas` | `#eaf2f8` | app background |
| `--surface` | `#ffffff` | cards and guidance surface |
| `--accent` | `#d97832` | active/selected emphasis |
| `--accent-secondary` | `#74618c` | secondary set indicator |
| `--correct` | `#2f7642` | correct state paired with check mark |
| `--incorrect` | `#9a3412` | incorrect state paired with a text/icon message |
| `--focus` | `#006d8f` | keyboard focus ring |

Typography:

- system sans-serif stack, no web font/network dependency;
- guidance text and visual choice labels use large, readable type;
- minimum body text 18 CSS pixels;
- choice word/letter text scales responsively but never clips.

## 3. Layout

### 3.1 Page shell

```text
+--------------------------------------------------+
| Set label                         Trial x of 5    |
+--------------------------------------------------+
|                                                  |
|              Guidance region                     |
|                                                  |
+--------------------------------------------------+
|  [ Choice ] [ Choice ] [ Choice ] [ Choice ]      |
|                                                  |
|  [ Choice ] [ Choice ]                             |
+--------------------------------------------------+
|                 Status / feedback                |
+--------------------------------------------------+
```

The shell shall:

- use at least 16 CSS pixels of safe outer padding;
- consume the viewport without requiring horizontal scroll;
- remain operable in portrait and landscape;
- use `min-height: 100dvh`, with a `100vh` fallback;
- reserve feedback space so layout does not jump after a response.

### 3.2 Header

Visible during active gameplay:

- `Set <set number> · <pass label>`;
- `Trial <current> of 5`;
- no numerical point score or star count.

Pass labels:

- Easy pass: `Practice`;
- Extended pass: `Challenge`.

The header may communicate progress, but shall not reveal which choices are correct.

### 3.3 Guidance region

The guidance region is always present before a selection:

| Guidance | Display |
| --- | --- |
| Letter sound | Replay-audio control only; no written target |
| Letter-name pronunciation | Replay-audio control only; no written target |
| Capital letter | One prominent uppercase letter represented by a visual/semantic text surface |
| Word pronunciation | Replay-audio control only; no written target |
| Picture | One prominent image with meaningful alt text |

Audio button:

- uses a local icon derived from `assets/icons/audio-unmuted-v2.svg`;
- visible label `Play instruction` for the first play and `Play again` after the first play;
- minimum 56 by 56 pixels;
- disabled only during media loading or while the player is known to be playing;
- does not navigate away.

The preliminary English recordings are language-specific MP3 assets sourced from `content/lang/english/audios/`. Their names begin with `letter-` for Sets 1-2 and `word-` for Sets 4-5; the UI shall not alter these names or infer a remote speech source.

Autoplay is best-effort and must not be required; the explicit replay control supports browser/user-agent autoplay restrictions.

### 3.4 Choice region

Choice controls are native `<button>` elements.

| Count | Base arrangement |
| --- | --- |
| 2 | 2 columns, one row |
| 3 | 3 columns on wide screens; 2+1 on narrow screens |
| 4 | 2 by 2 |
| 5 | 3+2 on wide screens; 2+2+1 on narrow screens |
| 6 | 3 by 2 on wide screens; 2 by 3 on narrow screens |

CSS Grid shall derive from container width rather than object ID or authored coordinate values. Coordinates define a stable slot model but are not absolute screen pixels.

Each choice:

- fills its grid area;
- has at least 44 by 44 pixels, preferably 88 by 88 or larger;
- keeps image aspect ratio and pads it consistently;
- has a visible 3 px focus outline with adequate offset;
- has no browser-default animation that changes its geometry;
- carries `aria-label` naming the visible letter, word, or depicted concept.

For image choices, the image itself is decorative within the button if the button's `aria-label` supplies the same meaning; otherwise the image alt text supplies the name and the button has no duplicate label.

## 4. State specification

### UI-01 Loading

Show:

- centered progress indicator;
- text `Loading game…`;
- no choices or guidance.

Behavior:

- transitions to the first playable trial after all mandatory current-trial resources are available;
- if loading/validation cannot finish, transitions to UI-08.

Acceptance:

```gherkin
Given a valid local content pack
When the game is opened
Then a loading state is visible until initial data is ready
And no external network request is attempted
And the loading state is replaced by the first playable trial
```

### UI-02 Awaiting choice

Show:

- progress header;
- applicable guidance;
- shuffled choices;
- status text `Choose the matching answer.`

Behavior:

- all choices enabled;
- only pointer, Enter, Space, and assistive-technology activation accepted;
- focus starts on the guidance audio button when present; otherwise on the guidance region or heading.

Acceptance:

```gherkin
Given the child has not answered the current trial
When the choices are displayed
Then exactly the configured 2 to 6 choices are available
And one choice is the target
And every choice can be activated by pointer or keyboard
```

### UI-03 Audio playback

Show:

- replay button has `aria-busy` while playback is starting;
- button returns to active state when playback ends or is blocked.

Acceptance:

```gherkin
Given the trial guidance is audio
When the audio is available
Then the player may play it explicitly without selecting an answer
And the learner may replay it repeatedly

Given autoplay is blocked by the browser
When the trial appears
Then the game still remains playable
And the explicit audio button can start playback
```

### UI-04 Correct feedback

After a correct selection:

- disable all choices;
- mark the selected card with the correct outline/background;
- show a check icon plus text `Correct`;
- announce `Correct` through a polite live region;
- advance automatically after 600 ms.

The 600 ms delay is an implementation value and shall not be used to time score logic.

Acceptance:

```gherkin
Given the learner selects the target
When the response is accepted
Then the selected answer has a check-marked correct state
And Correct is announced
And no second answer can be recorded
And the next trial appears once feedback completes
```

### UI-05 Incorrect feedback

After an incorrect selection:

- disable all choices;
- mark the selected card with an incorrect state;
- mark the actual target with the correct state;
- show a cross/X plus text `Not this one. The answer is shown.`;
- do not use color alone;
- announce the message;
- advance automatically after 900 ms.

Acceptance:

```gherkin
Given the learner selects a foil
When the response is accepted
Then the selected foil has an incorrect state
And the target is separately marked as correct
And a text/status announcement explains the outcome
And the retry is evaluated only after all five trials
```

### UI-06 Set transition

After a passed set attempt, show:

- heading `Great work`;
- `Continuing to Set <next number>.`;
- transition automatically after 800 ms, with a Continue button available for assistive users and autoplay-reduced cases.

After a failed attempt, show:

- heading `Let's try that set again`;
- text `You answered <score> of 5. We'll practice these again.`;
- transition through an explicit `Try again` button; do not auto-replay audio or move without learner action.

No success celebration, points, or reward animation is added in MVP.

### UI-07 Complete

Show:

- heading `You finished all the activities!`;
- short neutral completion text;
- one `Start again` button.

Behavior:

- no automatic replay loop;
- clicking `Start again` is the only UI action that clears completed progress;
- a reload of a completed page still shows the completed state.

### UI-08 Content error

Show:

- heading `This activity could not be loaded`;
- neutral text `The activity's content is incomplete. Please ask a teacher or content administrator for help.`;
- no choices and no fake "continue" action;
- in development mode, an expandable technical error list with source records and validation IDs.

Acceptance:

```gherkin
Given invalid release content
When the app validates it
Then the user sees a clear non-playable error state
And no target or score is fabricated
And the technical error identifies the failed validation rule
```

### UI-09 Runtime error

Show:

- heading `Something went wrong`;
- a `Reload` control;
- no silent restart.

Reporting errors are excluded: a failure to post an event must never replace the current gameplay state with an error screen.

## 5. Focus and keyboard behavior

- The first active control receives focus after a loading-to-trial transition.
- On an answer, focus shall remain associated with the selected button during feedback even while it becomes disabled, or move to the feedback heading if disabling removes focus.
- At next trial, focus moves to the audio button if present, otherwise to the guidance heading.
- At completion and content/runtime errors, focus moves to the state's heading.
- Tabbing follows visual DOM order.
- Enter and Space activate native buttons once.
- Focus indicator shall remain visible on all backgrounds.
- Reduced motion replaces translate/scale/fade transitions with immediate or cross-fade-only state changes.

## 6. Responsive behavior

At 320 CSS pixels wide:

- no horizontal scrolling;
- one-column header details may wrap;
- guidance remains visible;
- six choices form two columns by three rows;
- choice labels wrap only at natural word boundaries and may shrink to a still-readable 22 px.

At 768 CSS pixels and above:

- choice grid follows the wide arrangements;
- maximum content width is 960 px;
- unused outer space is balanced.

Landscape short-height devices may reduce margins first, then image dimensions. Touch target minimums and text legibility cannot be reduced.

## 7. Accessibility contract

- semantic `<main>`, headings, and buttons;
- `aria-live="polite"` for feedback;
- no alert role for routine correct/incorrect feedback;
- status and image meaning do not rely only on color;
- no keyboard trap;
- icon-only replay control has an accessible label;
- reduced-motion support;
- contrast must meet WCAG AA for text and controls;
- images have meaningful accessible descriptions for their depicted concept, not filenames.

## 8. Visual content mapping

Current supplied SVGs may be used for:

| Object | Asset |
| --- | --- |
| `bat` | `assets/images/bat.svg` |
| `can` | `assets/images/can.svg` |
| `cap` | `assets/images/cap.svg` |
| `cat` | `assets/images/cat.svg` |
| `man` | `assets/images/man.svg` |
| `map` | `assets/images/map.svg` |
| `mat` | `assets/images/mat.svg` |
| `pan` | `assets/images/pan.svg` |

For picture mode, an object without a matching local asset is invalid. The UI shall not display a written word in place of an unavailable picture.

## 9. Gherkin acceptance summary

```gherkin
Feature: Pick 1 of X gameplay

  Scenario: Display a valid trial
    Given valid content for the active set
    When a trial begins
    Then one guidance area and 2 to 6 choices are visible
    And exactly one choice is correct
    And the target and foil arrangement is randomized

  Scenario: Score a set attempt
    Given five trials for one set have been answered
    When at least four responses are correct
    Then the game advances to the next configured set/pass

  Scenario: Retry a set attempt
    Given fewer than four of five responses are correct
    When the attempt ends
    Then the same five guidance identities are retained
    And the learner is asked to try again
    And their next order is newly randomized

  Scenario: Offline launch
    Given the network is disabled
    When the packaged engine and language ZIP are extracted together
    Then the game becomes playable from file://
    And no external request is made

  Scenario: Invalid content
    Given a trial has more than six choices or no included target
    When release validation runs
    Then the release fails
    And gameplay does not conceal or repair the content
```

## 10. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 2026-11-27 | Initial MVP UI contract, including offline/content-error states and accessibility requirements. |
