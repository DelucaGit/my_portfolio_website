# New project pictures come as a monthly issue and pull request that the owner merges

Every project with a live site has a main picture and two previews, screenshots of the customer's site that go stale when the site changes. Once a month, and whenever it is started by hand, a workflow runs the picture check. For the projects whose sites have changed, it retakes their pictures, opens one issue labelled `ready-for-human` and one pull request from a `pictures/<date>` branch that closes it. The pull request shows each picture before and after and lists the texts around it to read again. The owner, or a Claude session, reviews it and merges. When nothing has changed, or while an earlier picture pull request is still open, the workflow creates nothing.

This keeps "issue first": a workflow writes the issue instead of a person, and the work arrives as a pull request like any other. It runs with its own fine-grained token, `PICTURE_CHECK_TOKEN`, because a pull request opened with GitHub's built-in token starts no workflows, and the pull request checks must run on this one too.

A project counts as changed only when two shots in a row, taken one right after the other, both reach the threshold. Some start pages move on their own: stadkoll, whose start page shows the latest blog post, once gave 19.7 % and then 0 % a moment later. One shot alone would open pull requests for nothing.

## Considered options

- **Commit the new pictures straight to `main`, like the build log (ADR 0001).** Rejected: the build log holds only what GitHub already records, so there is nothing to review. A new picture is different: it can catch a cookie banner, a half-loaded page or a campaign the customer runs for a week, and it can make the picture's alt text and the project's descriptions wrong. Someone has to look before Hostinger publishes it.
- **Only open an issue and let the owner retake the pictures by hand.** Rejected: the owner would still have to remember to run the command, and the issue could not show the new pictures.
- **Rewrite the texts automatically.** Rejected: whether a text still fits a new picture is a judgment; the pull request lists the texts so a person, or a Claude session, can do it.
- **Trust one shot.** Rejected: see stadkoll above.

## Consequences

- At most one picture pull request is open at a time; a run while one is open creates nothing, so the next one comes the month after it is merged or closed.
- The token must be renewed when it expires; the workflow fails until then.
- The first run on GitHub compares pictures taken on other computers with shots from Linux, and may find more projects changed than a person would.
