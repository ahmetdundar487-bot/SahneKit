# Contributing to SahneKit

Try a two-scene clip first. If something fails, include your operating system, browser and version, the selected format and the smallest sample text that reproduces the issue. Mention whether the failure occurs in preview, during export, or when reopening a project.

Please remove private photographs, recorded voices, access credentials and account details from a repro. A saved project may contain embedded media.

## Where to start

- **Captions** — improve sentence boundaries and reading time in `engine/project.js`. Test abbreviations, punctuation and Unicode text.
- **Motion** — add a procedural background to `engine/paint.js`. Use elapsed time and a stable seed, then add it to the style list, labels, palette and tests.
- **Accessibility** — test keyboard navigation, readable subtitles and short screen heights.
- **Localization** — separate user-facing strings from `studio/template.html` and `studio/app.js` and propose a language switch.

## Before opening a pull request

1. Keep the default editor offline and dependency-free. Use fictitious sample data.
2. Add a regression test where practical. Run `npm test` and the optional media suite if rendering changed.
3. Run `python3 tools/pack.py` after editing the source. Commit updated distributable files.
4. Explain the user-facing change and what you tested. Include a short example when a new format or template is added.

Contributions are distributed under the project’s MIT license.
