# New project pictures come as a monthly issue and pull request that the owner merges

Every project with a live site has a main picture and two previews, screenshots of the customer's site that go stale when the site changes. Once a month, and whenever it is started by hand, a workflow runs the picture check. For the projects whose sites have changed, it retakes their pictures, opens one issue labelled `ready-for-human` and one pull request from a `pictures/<date>` branch that closes it. The pull request shows each picture before and after and lists the texts around it to read again. The owner, or a Claude session, reviews it and merges. When nothing has changed, or while an earlier picture pull request is still open, the workflow creates nothing.

This keeps "issue first": a workflow writes the issue instead of a person, and the work arrives as a pull request like any other. It runs with its own fine-grained token, `PICTURE_CHECK_TOKEN`, because a pull request opened with GitHub's built-in token starts no workflows, and the pull request checks must run on this one too. Only the step that proposes the pictures gets it; the checkout keeps no credentials, so the steps that install packages and shoot the customers' sites never see it.

The same run also compares each walkthrough film's still picture with the project's start page today. Films are never recorded by the workflow: recording one is heavy, needs ffmpeg and needs a person to watch the result. A changed film only gets a line in the monthly issue, with the command to record it again. When pictures changed too, that is the same issue, and the pull request asks for the film to be recorded on its branch before merging. When only films changed, the workflow opens the issue alone, with no pull request, and while an earlier film-only issue is still open, the films it asks for are left out of every new issue and pull request; it recognises one by its title and its films by a hidden line of slugs in its text.

A project counts as changed only when two shots in a row, taken one right after the other, both reach the threshold. Some start pages move on their own: stadkoll, whose start page shows the latest blog post, once gave 19.7 % and then 0 % a moment later. One shot alone would open pull requests for nothing.

## Considered options

- **Commit the new pictures straight to `main`, like the build log (ADR 0001).** Rejected: the build log holds only what GitHub already records, so there is nothing to review. A new picture is different: it can catch a cookie banner, a half-loaded page or a campaign the customer runs for a week, and it can make the picture's alt text and the project's descriptions wrong. Someone has to look before Hostinger publishes it.
- **Only open an issue and let the owner retake the pictures by hand.** Rejected: the owner would still have to remember to run the command, and the issue could not show the new pictures.
- **Rewrite the texts automatically.** Rejected: whether a text still fits a new picture is a judgment; the pull request lists the texts so a person, or a Claude session, can do it.
- **Trust one shot.** Rejected: see stadkoll above.
- **Record changed walkthrough films in the workflow too.** Rejected: a film is a scripted visit with a drawn pointer, and whether it still works on a changed site (a link moved, a button renamed) only shows when someone watches it. The issue points the film out instead.
- **Open a separate issue for films when pictures changed too.** Rejected: one issue a month is easier to follow; the pull request that closes it asks for the film to be recorded on its branch.

## Consequences

- At most one picture pull request is open at a time; a run while one is open creates nothing, so the next one comes the month after it is merged or closed.
- A film is asked for in at most one open film-only issue at a time; the issue is recognised by its title and its films by the hidden line of slugs, so renaming it or removing that line makes the next run ask again (an open one without the line holds back every film).
- The token must be renewed when it expires; the workflow fails until then.
- The first run on GitHub compares pictures taken on other computers with shots from Linux, and may find more projects changed than a person would.
