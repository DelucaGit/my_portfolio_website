<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Issue first

Every piece of work in this repo starts as a GitHub issue, before any code is written. Create the issue (goal, background, tasks), then build on a branch and reference the issue from the pull request (`Closes #N`). The owner wants a full history on GitHub for everything that is built here.

One exception: `.github/workflows/update-build-log.yml` commits `src/data/build-log.json` straight to `main`, with no issue or pull request, and touches no other file (ADR 0001). Do not edit that file yourself or add anything to those commits; to change which projects have a build log, use an issue as usual (`buildLog` in `src/data/projects.ts`).

# Testing

Before running Playwright, read "Testing while you work" in README.md: which specs to run on a branch, and when the whole suite runs.

# Publishing

Hostinger builds and publishes the site from `main` on every push; GitHub Actions publishes nothing. Land work that spans several pull requests in `main` with a single merge, so the site is published once.

# Agent skills

## Issue tracker

Issues live in this repo's GitHub Issues, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

## Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

## Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
