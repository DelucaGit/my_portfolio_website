# Marcel Deluca: portfolio

The portfolio at [marceldeluca.se](https://marceldeluca.se). It is written for recruiters: who Marcel is, what he has built and how to reach him. The site is in Swedish. The design is called **Tyngdlös**: a paper-coloured page, a light and a dark theme, and painted landscapes behind browser windows that show the projects.

Built with Next.js 16 (App Router) as a static export. Hostinger builds and publishes it straight from this repository.

`JOURNEY.md` is the log of what was built and why.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run build` | Builds the static site into `out/` |
| `npm run lint` | ESLint |
| `npm run test:e2e` | Builds the site, then runs the whole Playwright suite |
| `npm run test:e2e:run` | Runs the suite against the `out/` that is already built |
| `npm run test:e2e:specs -- <specs>` | Runs only the named specs, in Chromium, against the `out/` that is already built |
| `npm run check:sites` | Asks every project's live site if it is still there |
| `npm run record:walkthrough -- <slug>` | Records a walkthrough film of a project's live site |
| `npm run refresh:pictures -- [slug ...]` | Retakes the main picture and the previews of the named projects (or of every project with a live site) from their live sites |
| `npm run refresh:pictures -- --check [slug ...]` | Checks which projects' live sites have changed their look, and which walkthrough films no longer match their start page; writes nothing in `public/` and leaves a report in `picture-check.json` |
| `npm run propose:pictures -- [--dry-run] [--report <file>]` | Reads the picture check's report and opens an issue and a pull request with new pictures for the changed projects (what the monthly workflow runs); `--dry-run` only prints them |
| `npm run update:build-log` | Fills `src/data/build-log.json` from the merged pull requests on GitHub (needs `BUILD_LOG_TOKEN`) |
| `npm run test:scripts` | Tests the scripts in `scripts/` (against recorded answers from GitHub and from the projects' sites, and made-up shots for the pictures) and the modules in `src/lib/` that have a `*.test.mts`, with Node's own test runner and no browser |

Node 22.18 or newer is needed (`check:sites`, `update:build-log` and `refresh:pictures` import TypeScript files directly). The GitHub workflow uses Node 24.

### Filling the build log by hand

`npm run update:build-log` reads the merged pull requests of every project with `buildLog` in `src/data/projects.ts` and rewrites `src/data/build-log.json`. Set `BUILD_LOG_TOKEN` to a fine-grained token that can read the pull requests of those repositories, private ones included. If nothing new was merged, the file is not touched. If GitHub does not answer for one repository, nothing is written.

### The build log updates itself

When a pull request is merged in a connected project, that project tells this repository, and the build log is updated within a minute or two:

1. `.github/workflows/notify-portfolio.yml` in the project sends a `build-log-merge` dispatch here, with the repository and the pull request number. The original is `templates/notify-portfolio.yml`; it is kept outside `.github/workflows` so it does not run here.
2. `.github/workflows/update-build-log.yml` here runs `npm run update:build-log`. If the file changed, it commits `src/data/build-log.json` straight to `main` as `Update build log from DelucaGit/UniClean-Website#42`, and Hostinger publishes the site. If nothing changed, nothing is committed.

That commit is the one exception to "every piece of work starts as an issue": it holds only what GitHub already records, so there is nothing to review. It never touches any other file. See `docs/adr/0001-build-logs-from-github-actions.md`.

You can also start it by hand under Actions → "Update the build log" → Run workflow, or with `gh workflow run update-build-log.yml`. The commit then says `from a manual run`.

The chain only works from `main`: GitHub runs dispatches only for workflows on the default branch.

### The Portfolio line

Each merge shows as one line in the build log. That line comes from a line in the pull request's description that starts with `Portfolio:`, written in Swedish as one short sentence without a full stop, for example `Portfolio: Visa en karta till Arabyvallen på kontaktsidan`. Without it the build log falls back to the title, which is in English. `.github/workflows/check-portfolio-line.yml` in each project fails a pull request until the line is there, and shows in the run summary what the portfolio will display. The original is `templates/check-portfolio-line.yml`. Editing the description later, even after the merge, changes the line on the next build log update.

### Connecting a project

Run `bash scripts/connect-build-log.sh` in Git Bash and follow it. On Windows, `bash` in PowerShell starts WSL instead, so run `& "C:\Program Files\Git\bin\bash.exe" scripts/connect-build-log.sh` there. It connects one or more repositories in one run, shows what each one already has, and walks you through:

- the fine-grained token `BUILD_LOG_TOKEN`: this repository and every connected one, with Contents read and write and Pull requests read-only. A fine-grained token gives every repository it picks the same permissions, and this repository needs write so the workflow can commit the build log. If the token already exists and reaches the repositories, nothing changes on GitHub; adding a repository to it keeps its value
- storing it as a secret where it is missing, or everywhere when the value is new (`gh secret set`)
- copying `templates/notify-portfolio.yml` and `templates/check-portfolio-line.yml` into each project that does not have them
- switching the project on with `buildLog: { repository: "owner/name" }` in `src/data/projects.ts` (an issue and a pull request, as usual)
- a first run by hand, which fills in the whole history

If branch protection is ever turned on for `main`, the workflow needs to be allowed to push past it.

### Why `--webpack`

`dev` and `build` run with `--webpack`. Turbopack is the default in Next.js 16, but the site that Turbopack builds does not work once it is published on Hostinger. Do not remove the flag.

The build is a static export (`output: "export"` and `trailingSlash: true` in `next.config.ts`): plain files in `out/`, one `index.html` per page. There is no server.

> Next.js 16 differs from older versions. Read the guide in `node_modules/next/dist/docs/` before changing app code (see `AGENTS.md`).

## The site

| Page | What is there |
| --- | --- |
| `/` | The start page, seven parts (below) |
| `/cv/` | The CV, with a print style and a PDF to download |
| `/projects/` | The project archive: every project in the split view |
| `/projects/<slug>/` | One project's case |
| `/services/<slug>/` | Four service pages. They are not linked from the start page; they only share the menu, the footer and the colours |

The start page, in order:

1. **Hero**: one sentence and the buttons "Läs CV" and "Se projekten" on one side, the hero flow on the other (under the text and buttons on a narrow screen). The hero flow is a calm panel, "Så jobbar jag", that shows one real piece of work from GitHub in six steps, from issue to published, with links to the issue and the repository. The steps come in one after the other once, in about six seconds, then the panel rests. With reduced motion, data saving or no JavaScript all six steps show at once and nothing moves. The work is a snapshot in `hero.flow` in `src/data/site.ts`; nothing is fetched from GitHub when the page is viewed.
2. **Projekt** (`#projekt`): the featured project in a browser window that plays a recorded walkthrough, then "Fler projekt": the **split view** with the nine next projects (names on the left, a preview window on the right that stays in place and follows the scroll, the pointer and the keyboard) and a link to all projects. Below 1024 px the projects are rows.
3. **Om mig** (`#om`): a short text that fills in word by word while you scroll.
4. **Vad jag gör**: three cards, "Hemsidor åt kunder", "Appar och produkter" and "Backend och cloud".
5. **Teknik** (`#teknik`): languages and tools, grouped by use.
6. **Vägen hit**: education and work on a timeline, read from the CV data.
7. **Kontakt** (`#kontakt`): mail, phone, a button that copies the e-mail address, LinkedIn and GitHub.

Every page has the sticky menu with a theme switcher (system, light, dark; remembered on the device), a "Hoppa till innehållet" link and the footer with the name as a large wordmark.

### Where things are

| Path | What |
| --- | --- |
| `src/data/site.ts` | All texts and settings for the site, the CV included |
| `src/data/projects.ts` | Every project |
| `src/data/services.ts` | The service pages |
| `src/lib/` | The layer between data and components. Components ask the project layer, `src/lib/projects.ts`, and get only what is ready to show: a project view (`getAllProjects()`, `getHomeProjects()`, `getFeaturedProject()`, `getProject()`) or a whole case page (`getCasePage()`). The raw project data never leaves `src/lib/` (lint enforces it) |
| `src/components/` | The parts of the pages. `projects/ProjectSplitView*` is the split view, used by the start page and the archive |
| `src/theme.css` | The colour tokens for both themes |
| `public/previews/` | The 2:1 screenshots for the split view: `<slug>.webp` (1280x640) and `<slug>-sm.webp` (640x320) |
| `public/walkthroughs/` | The walkthrough films: `<slug>.mp4`, `.webm` and `.webp`. Their length and steps are in `src/data/walkthroughs.json`, written by the recording |
| `scripts/` | The link check and the recording script |
| `tests/e2e/` | The Playwright suite. `support/site.ts` is the one file in it that reads `src/data/projects.ts`, to know what the built site should show |

A new project needs an entry in `src/data/projects.ts` and its two files in `public/previews/`. `tests/e2e/project-files.spec.ts` checks that every project's preview files, `image` and the pictures and films on its case page are in the built site, and names the project and the file that is missing.

## Change the featured project

One line in `src/data/site.ts`:

```ts
featuredProject: "fcvaxjo-app" satisfies ProjectSlug,
```

Put another project's slug there. What follows by itself:

- the card with the walkthrough at the top of the project section,
- "bland annat …" in Om mig, with its link,
- the card "Appar och produkter" under Vad jag gör (name, the first two things it is built with, screenshot and link),
- the list under the card: the new featured project leaves it and the old one takes its place by year.

A slug that no project has stops the build (TypeScript refuses it).

What does **not** follow:

- **The card "Hemsidor åt kunder".** Its project is its own line, `whatIDo.clients.project`. The link, the address bar and the screenshot follow that line, but the sentence in `whatIDo.clients.text` names FC Växjö Reborn in plain words. Change both.
- **The text on the card "Appar och produkter".** `whatIDo.products.text` also mentions Sabaah Al-Wuruud, and `whatIDo.products.second` is the project in the small window on top. If the new featured project is that same project, the small window is hidden.
- **The CV.** `cv.experience` mentions projects by name.
- **The film.** A project without a recorded walkthrough shows its screenshot (`image`) in the card instead. A film exists for `fcvaxjo-reborn`, and for `andalus-calendar`, which is commented out in `src/data/projects.ts` for now.

`homeProjectCount` in the same file is how many projects the start page shows: the featured one plus the newest of the others.

## Record a new walkthrough

The film in the featured card is a recording of the real site, made by a script that moves a drawn pointer around like a visitor.

1. Install [ffmpeg](https://ffmpeg.org/) with libx264, libvpx-vp9 and libwebp, on the `PATH` (or set `FFMPEG=<path>`). Playwright's Chromium must be installed: `npx playwright install chromium`.
2. Describe the visit in `scripts/record-walkthrough.mjs`: add an entry for the project's slug to `SITES` at the top of the file (the address, where the pointer rests, and the steps: rest, scroll, click, move, hover). Each step has the Swedish text that is shown under the film. The last step must bring the page back to where it started, so the film loops without a jump. The visit must be read-only.
3. Run `npm run record:walkthrough -- <slug>`. It writes `public/walkthroughs/<slug>.mp4`, `.webm` and `.webp` (the still image), and the film's length and the steps with their times to `src/data/walkthroughs.json`, under the slug. The site reads that file, so the film is ready to show. A contact sheet for a quick look lands in a `walkthrough` folder in the system's temp directory; the script prints its path. Commit the films and `src/data/walkthroughs.json` together, and never edit the file by hand: to change a text, change it in `SITES` and record again.
4. Run `npm run test:e2e`. It checks that each film is there in both formats, that the steps fit the film's length, and that no film is left on the server for a project that has no recording in `src/data/walkthroughs.json`.

The film is only shown for the featured project. It plays muted and without controls while at least a third of it is on screen. Visitors who ask for reduced motion or save data see the still image.

## Retake a project's pictures

Every project with a live site has a main picture (`image`, also the first picture on its case page) and a preview in two sizes (`public/previews/<slug>.webp`, 1280 x 640, and `<slug>-sm.webp`, 640 x 320). They are screenshots of the customer's site, and they go stale when the site changes. One command takes them again:

1. Playwright's Chromium must be installed: `npx playwright install chromium`.
2. Run `npm run refresh:pictures -- <slug>` for one project, or `npm run refresh:pictures` for all of them. It writes over the main picture and both previews, with the same file names, sizes and formats as today, so nothing in `src/data/projects.ts` changes. It prints one line per project: retaken, or skipped and why.
3. Look at the new pictures with `git diff` (or open them) before you commit. `git checkout -- public` takes them back. A new picture can make the picture's alt text or the project's texts wrong; read them again.

How each project is shot is its **capture recipe**, in `scripts/capture-recipes.mts`: which page, the window size, how far down the page, the main picture's size, and what to hide (cookie banners, chat bubbles). Animations are switched off and the command waits for the page, its fonts and its pictures, so an unchanged site gives the same pictures twice in a row. The preview is always the top of the same shot, cut to 2:1.

A project is skipped, and its pictures stay as they are, when it has no live site, when its site has ended (`siteStatus: "ended"`, or `site-check.json` from the link check says so), when the site cannot be reached, or when it has no recipe. Two projects have no recipe on purpose: `fcvaxjo`, whose pictures show the club's old site at the address `fcvaxjo-reborn` now uses, and `uniclean-partners`, whose main picture is a designed mockup and not a screenshot. Case pictures, phone screenshots and walkthrough films are not retaken.

A new project with a live site needs a recipe: `npm run test:scripts` fails until it has one, or until it is listed in `KEPT_AS_THEY_ARE` in the same file. The test also checks that every recipe gives a main picture of the size and format the file has today.

### Check which sites have changed

`npm run refresh:pictures -- --check` (or `--check <slug> ...`) is the **picture check**: it takes the same shots but writes nothing in `public/`. It compares each new main picture with today's and prints one line per project: changed, unchanged, skipped (and why) or failed (and why), with the share of the picture that changed. The previews are cut from the same shot, so they follow the main picture.

A pixel counts as changed when its colour has moved by more than a small tolerance, so the noise JPEG and WebP add does not count. A project counts as changed when 5 % or more of its main picture has changed, on two shots in a row: a new number or word stays far under that, a new box or a redesigned hero goes over it. When the first shot reaches the threshold, the check takes a second one right away, and the project counts as changed only if that one does too; some start pages move on their own (stadkoll once gave 19.7 % and then 0 %). The threshold and the tolerance are `CHANGE_THRESHOLD` and `PIXEL_TOLERANCE` in `scripts/picture-difference.mts`, with the numbers they were chosen from.

The check also looks at the **walkthrough films**. For each slug in `src/data/walkthroughs.json` it shoots the project's start page the way the film's first frame shows it (a 1280 x 800 window, at the top) and compares the shot with the film's still picture, `public/walkthroughs/<slug>.webp`. It prints one more line per film, marked `(film)`. A film whose project is not in the project list (`andalus-calendar`, which is commented out), has no live site or has ended is skipped. A film counts as changed at 15 % (`FILM_CHANGE_THRESHOLD`), again on two shots in a row. That is higher than for pictures because a film is recorded differently: the recording leaves animations running, the still has been compressed twice, and the pointer the film draws is in the still but never in the shot. Unchanged films measured 3.8 % and 5.3 %, real changes 27 % and more. The check never records a film; it only reports it.

The check also writes a report, `picture-check.json` (git ignores it; `--report <file>` puts it elsewhere), for a workflow to read. Its shape is in `scripts/picture-check-report.mts`. The check ends with exit code 0 whatever it finds; only a wrong slug, a broken recipe or a browser that will not start stops it with an error.

### The monthly picture check

`.github/workflows/monthly-picture-check.yml` runs the picture check on the 1st of every month at 05:00 UTC, and whenever you start it under Actions → "Monthly picture check" → Run workflow (or `gh workflow run monthly-picture-check.yml`). Like every workflow started by hand or on a schedule, it only runs from `main`.

After the check, `npm run propose:pictures` reads the report and decides:

- When no project and no film has changed, it creates nothing.
- When a pull request from a branch starting with `pictures/` is still open, it creates nothing, so a second run never opens a second pull request. Merge or close the open one first.
- When projects have changed, it retakes the pictures of the changed projects only, opens one issue (labelled `ready-for-human`) and one pull request from a branch `pictures/<date>` that closes it. The retake is a third shot, so each retaken main picture is compared with today's once more; a project whose retake no longer differs by the threshold is left out and its files are put back. It pushes the branch before it opens the issue (on `pictures/<date>-2` and on when that name is taken), and closes the issue again with a comment if the pull request cannot be opened, so a failed run leaves no issue behind. The pull request shows each picture before and after, and lists each project's picture texts and descriptions to read again; sites the check could not shoot are listed in the issue. It never commits to `main`, so nothing is published until you merge. Texts are never rewritten automatically: rewrite them on the pull request's branch, yourself or with a Claude session.
- Changed walkthrough films get one line each in the same issue, with the command to record them again (`npm run record:walkthrough -- <slug>`). When pictures changed too, the pull request asks you to record the film on its branch before merging. When only films changed, it opens the issue alone, with no pull request. A film that an earlier film-only issue still open asks for is left out of every new issue and pull request. It knows such an issue by its title, which starts with "Record the walkthrough film", and its films by a hidden line at the end of its text, `<!-- picture-check-films: <slugs> -->`; an open one without that line holds back every film. Films are never recorded automatically: see [Record a new walkthrough](#record-a-new-walkthrough).

`npm run propose:pictures -- --dry-run --report <file>` prints the issue, the commit and the pull request it would create from a report, without asking GitHub anything and without retaking anything. The decisions and texts live in `scripts/monthly-pictures.mts`. Why the workflow opens a pull request instead of committing to `main` like the build log: `docs/adr/0002-monthly-picture-pull-requests.md`.

#### The token it needs

The workflow uses its own token, the secret `PICTURE_CHECK_TOKEN`, not GitHub's built-in one: a pull request opened with the built-in token starts no workflows, so the pull request checks would never run on it. To create it:

1. On GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Resource owner: your account. Repository access: only this repository.
3. Repository permissions: **Contents** read and write (to push the `pictures/` branch), **Pull requests** read and write, **Issues** read and write. Metadata read-only comes with them.
4. Pick an expiry, generate the token and copy it.
5. Store it in this repository: `gh secret set PICTURE_CHECK_TOKEN` and paste it, or Settings → Secrets and variables → Actions → New repository secret.

Only the step that proposes the pictures gets the token: the checkout keeps no credentials, so installing the packages and the browser and shooting the customers' sites run without it, and the script hands it to git only to push the `pictures/` branch.

When the token expires, the workflow fails at the step that proposes the pictures; create a new one the same way. If branch protection is ever turned on for `main`, nothing changes here: the workflow only pushes `pictures/` branches.

## Mark a project as ended

When a customer closes their site, the button "Besök sidan" must not lead to a broken page. It is then shown switched off with the text "Kunden har avslutat projektet": on the start page, in the archive and on the project's page.

**On the published site it only happens by hand.** Add one line to the project in `src/data/projects.ts`:

```ts
siteUrl: "https://example.se",
siteStatus: "ended",
```

Keep `siteUrl`: a project with an empty `siteUrl` has no button at all. Remove the line to undo. The line always wins over the link check below, so it also covers a domain someone else has taken over, where the address still answers.

**The link check does not reach the published site.** `npm run check:sites` (`scripts/link-check.mts`) asks every project's `siteUrl` and writes the answers to `site-check.json`. A site counts as ended only when its domain no longer exists or it answers 404 or 410. A timeout, a server error or anything else unclear counts as unknown, and the button stays. A build that finds the file uses it. But the file is not in git, and Hostinger builds from the repository, so Hostinger's build never has it. Use the check to find sites that are gone, then add `siteStatus: "ended"` to them.

The GitHub workflow (`.github/workflows/deploy.yml`) runs the check and a build on every push to `main` and when started by hand. It is only a check: its result is printed in the run's log and goes nowhere else.

If you run `npm run check:sites` on your own machine, `site-check.json` stays in the folder and the next local build uses it. Delete the file afterwards, or the tests that expect a working button for every project can fail.

## Tests

One seam: Playwright against the built static site. The tests do what a visitor does (scroll, point, press keys, read) and never look at internals.

```bash
npm run test:e2e                      # build, then run everything
npm run test:e2e:run                  # run against the out/ that exists
npx playwright test split-view        # one file
```

The first time: `npx playwright install chromium webkit`.

- Chromium runs everything. WebKit (Safari's engine) runs the tests tagged `@webkit`: a small set that checks each part of the site once.
- The suite builds two more copies of the site before it starts (about a minute each, and only when `out/` is newer). Both are built by the real `next build` with a test scenario set:
  - `out-ended/`, in which two projects have ended: one is marked as ended (`endedProject`), the link check's result file (`siteCheckFile`) says another's site is gone. The one marked as ended is also its featured project (`featuredProject`), so the featured card shows the button even when the real featured project has no live site.
  - `out-featured/`: `featuredProject` makes another project the featured one, `newProject` adds a new project without a picture, `buildLogFile` reads the build log from a fixed file, and `forwardedIdea` turns one idea into a project.

  A scenario reaches the build as one value, the `E2E_SCENARIO` variable, which the test support writes with `scenarioEnvironment()` from `src/lib/build-inputs.ts`. That module is the only place that reads it: it checks the scenario once (a slug that names no project, or a new project without the fields a project needs, stops the build with an error naming the field) and hands the rest of the build data already changed for the scenario. A build with a scenario writes to its own folder (`outputDirOf()`: `out-ended/` when a project has ended, otherwise `out-featured/`), so `out/` is never overwritten. Hostinger's build sets no scenario, so it never reaches the published site.
- Three small static servers are started on port 4173 and the two after it. `E2E_PORT=<port>` moves them, for example when two checkouts run the suite at the same time. A server left over from an earlier run on the same port is reused; if the tests see an old page, look for a stale `node` process there.
- The copies do not notice changes in the source. Run `npm run build` (or `npm run test:e2e`) after a change and they follow.

### Testing while you work

The whole suite builds the site three times and runs WebKit too: about five minutes alone, and several times that when other checkouts run it at the same time. `npm run test:scripts` needs no build and no browser and is done in a few seconds: run it on every change. For Playwright, on a working branch:

1. `npm run build` once after your change.
2. `E2E_PORT=<port> npm run test:e2e:specs -- <the specs your change touches>`, in one invocation. Give every checkout or worktree its own port, at least three apart (4200, 4210, …).
3. Run the whole suite (`npm run test:e2e`) once, on the branch that goes to `main`, with nothing else running.

A test that times out under load and passes when it runs alone is a timing problem in the test: note it, and fix the test on its own issue.

## Deploy

Hostinger builds and publishes the site itself, straight from this repository. Nothing is uploaded from GitHub. The `FTP_*` secrets in the repository's GitHub settings are no longer used and can be deleted.

A push to `main` also runs `.github/workflows/deploy.yml`: `npm ci`, the link check and `npm run build`. It only shows whether the check and the build still work; nothing from it reaches the published site.

Every piece of work starts as a GitHub issue and is built on a branch (see `AGENTS.md`). The one exception is the build log commit described under "The build log updates itself".
