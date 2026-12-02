# Build logs come from a GitHub Action that commits straight to main

Projects and ideas in progress show a build log: the pull requests merged in their repository. When a pull request is merged there, a small workflow in that repository sends a `repository_dispatch` to this repository. A workflow here then fetches the merged pull requests of every repository with a build log and commits the build log file straight to `main`, only when something changed. Hostinger publishes that push like any other.

This is the one exception to "issue first": the workflow may change the build log file and nothing else, without an issue or a pull request. The file holds what GitHub already records, so there is nothing to review, and an issue for every line would bury the history the owner wants to read.

## Considered options

- **Fetch during Hostinger's build.** Rejected: nothing else on the site is fetched at build time, the build would depend on GitHub answering, and only public repositories could be read.
- **A snapshot someone refreshes by hand.** Rejected: someone has to remember to run it, which is the thing this was meant to remove.

## Consequences

- Every merge in a repository with a build log publishes the site.
- One fine-grained token, stored as a secret in each of those repositories, can write to this repository and read theirs.
