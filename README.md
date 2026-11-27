"# pick-1-of-x-vocabulary"

## Specification baseline

The source-of-truth product and implementation specifications are:

- [PRD](specs/PRD.md) - product goals, MVP scope, content requirements, and non-goals.
- [DEVSPEC](specs/DEVSPEC.md) - behavior, architecture, data model, offline integration, and packaging.
- [UISPEC](specs/UISPEC.md) - screens, states, responsive layout, accessibility, and Gherkin acceptance.
- [TESTSPEC](specs/TESTSPEC.md) - test matrix, fixtures, offline checks, event contract, and release gates.

The supplied `content/lang/english/pick_one.json` is a prototype content instance, not yet a valid complete release pack. The specifications explicitly document its validation gaps and define a preliminary 20-file English MP3 inventory under `content/lang/english/audios`."

## Development preview

To preview available content while the full six-set JSON is incomplete, run:

```powershell
npm.cmd run dev
```

Configure the selected content through `.env.development`:

```dotenv
VITE_CONTENT_PREVIEW=true
VITE_PREVIEW_SETS=001
VITE_PREVIEW_TRIALS_PER_SET=1
VITE_PREVIEW_PASSES=easy
VITE_PREVIEW_EASY_CHOICES=2
VITE_PREVIEW_EXTENDED_CHOICES=4
```

`VITE_PREVIEW_SETS` accepts a comma-separated selection of set IDs. A selected set is still fully validated, and invalid trials or missing media remain blocking errors. The preview mode is ignored by production builds and is clearly labelled in the UI."
