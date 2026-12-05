# Coding standards

Judgement calls for review. Rules a tool can check live in `eslint.config.mjs`, TypeScript and the Playwright suite instead.

Name things with the words in `GLOSSARY.md`. A new concept gets its entry there in the same change.

## Content lives in the data layer

- Every text a visitor reads lives in `src/data/`. Components render it; they hold no copy of their own.
- Keys are in English, the site text is in Swedish.
- A project that the data points to by slug (`featuredProject`, a card's `project`) is named through that slug only. Running text that also spells out the project's name drifts from the slug the day someone changes it.

## Components ask the project layer

- Components and pages get projects from `src/lib/projects.ts` (lint enforces the import), as project views and whole case pages. The raw `Project` from `src/data/projects.ts` stays inside `src/lib/`. Derived facts belong in the view: a project's address, whether its site has ended, its walkthrough. A component that needs something new of a project gets a new field in the view; it does not work it out itself.

## One test seam

- Tests are Playwright against the built static site, and they do what a visitor does: scroll, point, press keys, read what is on screen and what a screen reader gets.
- A good test names a behaviour ("when I scroll past TakKoll the window shows TakKoll") and breaks only when that behaviour breaks.
- Tests may read the project layer (`@/lib/projects` and its modules) to know what the site should show: which projects, their names, their case links, which files they need. The project data itself is test input too, and reaches the specs through `tests/e2e/support/site.ts`, the one file in `tests/` that imports the data file (lint enforces it). What they assert on is always the built site: never what an internal function returns, a component's state or a CSS class name.
- A test scenario (`TestScenario` in `src/lib/build-inputs.ts`) builds into its own output folder and never changes the build Hostinger publishes. Test support hands the build a scenario through `scenarioEnvironment()`, not through variable names of its own.

## Style

- CSS modules, using the colour variables in `src/theme.css` (`--bg`, `--card`, `--ink`, `--mut`, `--accent` and the rest). New code uses these names directly.
- New code matches the surrounding file: naming, structure, how it reaches shared pieces in `src/components/ui/` and `src/styles/shared.module.css`.
