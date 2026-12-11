# Glossary

The words this site is built with. The visitor reads them in Swedish; code, comments and issues use the English name.

## The site

| Swedish | English (in code) | Meaning | Where |
|---|---|---|---|
| Tyngdlös | Tyngdlös | The site's design: theme, fonts, menu, footer, hero | `src/theme.css`, `src/components/` |
| Utvalt projekt | featured project | The one project at the top of the project section, with its walkthrough. Chosen by one line in the data | `featuredProject` in `src/data/site.ts`, `getFeaturedProject()` |
| Delad vy | split view | Project names on one side, a preview window on the other that follows the scroll. On the start page and in the archive | `ProjectSplitView`, `ProjectSplitViewClient` |
| Förhandsvisning | preview window | The split view's window that shows the active project | `previewWindow()` in the tests |
| Aktivt projekt | active project | The project the split view's window shows. The scroll picks it at the scroll line, unless a pointer that moved or the focus took over; then the page has to scroll a bit further first. All the rules live in one module without DOM or React | `createActiveProjectTracker()` in `src/lib/active-project.ts`, `useActiveProject` |
| Skrollinjen | scroll line | The height in the window, 45 % down, where a name becomes the active project. Near the ends of the page it slides towards the first and the last name | `SCROLL_LINE`, `projectAtScrollLine()` in `src/lib/active-project.ts` |
| Projektarkivet | project archive | `/projects`: every project in the split view, newest first | `ProjectsArchive` |
| Case, projektsida | case page | `/projects/<slug>`: one project told in sections. The project layer hands it out whole: the project's view, the sections, the neighbouring projects | `ProjectCaseStudy`, `getCasePage()`, `CasePage` |
| Inspelad genomgång | walkthrough | A recorded film of a project's live site, with timed steps. The recording writes both the films and the steps; nothing is copied by hand | `src/data/walkthroughs.json`, `public/walkthroughs/`, `npm run record:walkthrough`, `src/lib/walkthrough.ts` |
| Arbetsflödet i heron | hero flow | The calm panel beside the hero text that shows one real piece of work from GitHub in six steps, from issue to published. The steps come in once, then it rests. A snapshot: nothing is fetched when the page is viewed | `HeroFlow`, `hero.flow` in `src/data/site.ts` |
| Uppspelningen | the play | The one time the hero flow's steps come in, one after the other, by opacity only. It starts when a third of the panel is on screen and never starts again | `data-play` on the panel, `STARTS_AT` in `HeroFlow`, "The play" in `HeroFlow.module.css` |
| Den färdiga panelen | finished panel | The hero flow with all six steps showing and nothing moving. What the server sends, what the play ends in, and all a visitor gets when motion is not welcome or without JavaScript | `HeroFlow` without `data-play` |
| Rörelse är välkommen | motion welcome | The visitor has not asked for reduced motion and is not saving data, so something may play by itself. Asked in one place by the hero flow and the walkthrough film | `src/lib/motion-welcome.ts` |
| Om mig | about | The about section on the start page, filled in word by word on scroll | `About` |
| Vad jag gör | what I do | The three cards under Om mig | `WhatIDo` |
| Vägen hit | timeline | Education and work, from the CV data | `Timeline`, `getTimeline()` |
| Tjänster | services | The service pages under `/services` | `src/data/services.ts`, `ServiceCaseStudy` |

## A project

| Swedish | English (in code) | Meaning | Where |
|---|---|---|---|
| Projektlagret | project layer | Where components get projects and every fact derived from one. It hands out project views and case pages only; the raw project data stays inside `src/lib/`. Components import it only through `@/lib/projects` (lint enforces both) | `src/lib/projects.ts` and the modules it re-exports |
| Projektvyn | project view | What a visitor sees of one project: case link, address, site state, code link, picture, previews, walkthrough, facts. The only form of a project that leaves the project layer | `ProjectView`, from `getAllProjects()`, `getHomeProjects()`, `getFeaturedProject()`, `getProject()` |
| Projektets filer | project files | Where a project's files live, by slug: previews, picture, case media, films | `src/lib/project-files.ts`, `public/projects/<slug>/`, `public/previews/` |
| Sidans läge | site state | live (with its address), ended, or none (the project has no live site) | `ProjectSite` |
| Kunden har avslutat projektet | ended | The customer has closed the site: the "Besök sidan" button stands switched off | `siteStatus: "ended"` in the data, or the link check |
| Länkkontrollen | link check | Asks every live site if it is still there, before the build | `scripts/link-check.mts` (run by `scripts/check-sites.mjs`), `site-check.json`, `src/lib/site-check.ts` |
| Huvudbild | main picture | A project's screenshot, `image` in the data: shown in the featured card when there is no film, and as the first picture on the case page | `image` in the project data, `public/projects/<slug>/` |
| Förhandsbild | preview | The 2:1 screenshot of a project in the split view, in two sizes (1280 x 640 and 640 x 320). A project has one when it has a main picture | `public/previews/<slug>.webp`, `<slug>-sm.webp`, `ProjectPreview` |
| Ta om bilderna | retake | Takes a project's main picture and previews again from its live site and writes them over today's, with the same names, sizes and formats. Skips, with the reason, a project without a live site, an ended one, one whose site cannot be reached and one without a capture recipe | `npm run refresh:pictures`, `retakePictures()` in `scripts/project-pictures.mts` |
| Fotorecept | capture recipe | How one project's pictures are retaken: the page, the window size, how far down, the main picture's size and what to hide before the shot. All in one file; a project with a live site and no recipe keeps its pictures on purpose | `CAPTURE_RECIPES`, `KEPT_AS_THEY_ARE` in `scripts/capture-recipes.mts`, `CaptureRecipe` |
| Bildkontrollen | picture check | Takes the same shots as a retake but writes nothing in the project's files: compares each new main picture with today's and reports, per project, the share of changed pixels and whether it reaches the threshold. Also compares each walkthrough film's still picture with its start page today. A project or film not to be shot is skipped; one that should have been but could not is failed | `npm run refresh:pictures -- --check`, `checkPictures()` in `scripts/project-pictures.mts`, `picture-check.json`, `PictureCheckReport` in `scripts/picture-check-report.mts` |
| Inaktuell film | changed film | A walkthrough film whose start page today differs from the film's still picture (its first frame) by at least the film threshold, on two shots in a row. Never recorded again automatically: the monthly issue lists it with the command to record it | `CheckedFilm` in `scripts/picture-check-report.mts`, `FILM_CHANGE_THRESHOLD` in `scripts/picture-difference.mts` |
| Månadens bildkontroll | monthly picture check | Once a month (or by hand), the picture check runs on GitHub; for the projects that changed it retakes their pictures and opens one issue and one pull request, which the owner reviews and merges. Changed films are listed in the same issue; with only films changed it opens the issue alone. Creates nothing when nothing changed, while a picture pull request is still open, or (films only) while an earlier film issue is open | `.github/workflows/monthly-picture-check.yml`, `npm run propose:pictures`, `proposeNewPictures()` in `scripts/monthly-pictures.mts`, `pictures/<date>` branches, `FILM_ISSUE_TITLE_PREFIX` |
| Tröskeln | threshold | The share of a main picture's pixels that must change for the picture check to call a project changed. A pixel counts as changed only when its colour moves more than the tolerance, so compression noise does not count. Two shots in a row must reach it, so a start page that moves on its own does not count. Films have their own, higher threshold, because a film is recorded differently from a shot | `CHANGE_THRESHOLD`, `FILM_CHANGE_THRESHOLD`, `PIXEL_TOLERANCE`, `changedShare()` in `scripts/picture-difference.mts` |
| Sektioner | case sections | The case page's parts, in order, with their fallback texts already chosen | `CaseSection` in `src/lib/case-page.ts`, `sections` in `CasePage` |
| Sidans eget innehåll | case content | What a case page holds apart from the project views: search engine texts, the facts line, the summary, the landscape, the first picture, the sections. Built from the project's data; `getCasePage()` adds the project's view and the neighbours | `CaseContent`, `buildCaseContent()` in `src/lib/case-page.ts` |
| Kund, Eget projekt | made for | Who a project was built for, shown as a label right after its name in the split view's list. Kund is a paying customer or an association and stands in the accent colour; Eget projekt is something I built for myself and stands in white. Every project has one, and the build accepts no third | `madeFor` in the project data, `MADE_FOR`, `site.projects.splitView.madeFor` |
| Slug | slug | A project's id: its address, its folder and its file names | `ProjectSlug` |
| Nytt projekt | new project | A project that has no picture yet, often one that was an idea until lately. Shown everywhere like any project, with its landscape in place of the picture and a mark, "Nytt · pågår", so the visitor knows why it looks bare. The mark goes away when the picture comes | `isNew` and `landscape` in `ProjectView`, `NewProjectMark`, `NewProjectLandscape` |

## An idea

| Swedish | English (in code) | Meaning | Where |
|---|---|---|---|
| Idé | idea | Something I want to build but have not started, told as what, why and how I plan to build it. When I start building it, it becomes a project with the same slug, and its old address sends the visitor on to the project. An idea that has not become a project never shares a slug with one, and an idea marked `becameProject` always has one: the type in the data file stops the build | `src/data/ideas.ts`, read only through the idea layer `@/lib/ideas` (lint enforces it) |
| Idéer | ideas | `/ideer`: every idea, in the order of the data, reached from the menu right after Projekt and from the footer | `IdeasList`, `getIdeas()` |
| Vidareskickning | idea forward | `/ideer/<slug>` of an idea that has become a project: a page that sends the visitor on to `/projects/<slug>` with a meta refresh and shows a link to follow, so it works without JavaScript. The idea no longer shows on `/ideer` | `IdeaForward`, `getIdeaForward()` |
| Idésidan | idea page | `/ideer/<slug>`: one idea told in parts, always in this order: what, why, how I plan to build it | `IdeaArticle`, `getIdeaPage()` |
| Steg | steps | An order that an idea follows, shown under "Vad det är" on its idea page as a numbered list with a caption. It can end with one exception, set apart from the list: what happens when no step applies. Text, not a picture. Only an idea that has steps in the data shows them | `steps` in the idea data, `IdeaSteps`, `IdeaArticle` |
| Skiss | sketch | A still picture of how an idea's user interface could look: built in HTML and CSS so it follows the theme, or a screenshot of a throwaway prototype when one exists, shown in a browser window. Shown on the idea page under the header, with a caption, and given to screen readers as one image with its description. Nothing in it can be used. Only an idea that has `sketch` in the data shows one; the sketch itself is a component listed by slug, and the build stops if the idea has none | `sketch` in the idea data, `IdeaSketch`, `src/components/ideas/sketches.tsx`, `src/components/ideas/codepump/CodePumpSketch.tsx`, `src/components/ideas/podium/PodiumSketch.tsx` |
| Pågår just nu | in progress now | The new projects, listed above the ideas on `/ideer`, so the page shows what I have just started and what I want to build. Each shows its name, one sentence and the latest line of its build log, if it has one yet, and links to its case page. Not shown when no project is new | `InProgress`, `getProjectsInProgress()` |

## A build log

| Swedish | English (in code) | Meaning | Where |
|---|---|---|---|
| Så har det byggts | build log | The last part of a case page: the pull requests merged in the project's repository, oldest at the top and the latest merge at the bottom, each told in one Swedish line. Only projects that are switched on in the data have one, never a repository where someone else does the work. Shown only when there is at least one merge. GitHub is the only source; nothing is written by hand | `src/data/build-log.json`, `buildLog` in the project data, `getBuildLog()`, `BuildLog` |
| Portfolioraden | portfolio line | The short Swedish line in a pull request that tells what was added. Shown in the build log; the pull request's title stands in when it is missing | `line` and `fromTitle` in `Merge`, `src/lib/build-log.ts` |

## The build

| Swedish | English (in code) | Meaning | Where |
|---|---|---|---|
| Byggets indata | build inputs | Everything the build is made from besides the code: the projects, the featured project's slug, the ideas, the link check's result and the build log, already changed for the test scenario when there is one. The project layer and the idea layer take what they get here | `getBuildInputs()` in `src/lib/build-inputs.ts` |
| Testscenario | test scenario | What the tests' own builds change: an ended project, another featured project, a new project, a forwarded idea, a fixed build log, a link check result. One value (`E2E_SCENARIO`) that the test support writes and the build reads and checks in one place; a build with one writes to its own folder and never changes what Hostinger publishes | `TestScenario`, `scenarioEnvironment()`, `outputDirOf()` in `src/lib/build-inputs.ts`, `tests/e2e/support/build-test-sites.ts` |
