#!/usr/bin/env bash

set -euo pipefail

if [[ -t 1 ]] && command -v tput >/dev/null 2>&1 && [[ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]]; then
  BOLD=$(tput bold); DIM=$(tput dim); RESET=$(tput sgr0)
  BLUE=$(tput setaf 4); GREEN=$(tput setaf 2); YELLOW=$(tput setaf 3)
else
  BOLD=""; DIM=""; RESET=""; BLUE=""; GREEN=""; YELLOW=""
fi

TOTAL_STAGES=0

_STAGE_INDEX=0
WRITTEN_SECRET=()
SKIPPED=()

_clear() {
  [[ -t 1 ]] || return 0
  if command -v tput >/dev/null 2>&1 && tput clear 2>/dev/null; then return 0; fi
  printf '\033[2J\033[3J\033[H'
}

banner() {
  _clear
  printf '\n%s%s  %s%s\n' "$BOLD" "$BLUE" "$1" "$RESET"
  printf '%s  %s stages%s\n\n' "$DIM" "$TOTAL_STAGES" "$RESET"
  printf '%s  You drive the browser; this wizard tells you exactly what to do and\n' "$DIM"
  printf '  asks before it changes anything. Stop any time with Ctrl-C and run it\n'
  printf '  again later: it checks what is already done.%s\n' "$RESET"
  pause "Ready to start?"
}

stage() {
  _clear
  _STAGE_INDEX=$((_STAGE_INDEX + 1))
  printf '\n%s%s▸ Stage %s/%s · %s%s\n' \
    "$BOLD" "$BLUE" "$_STAGE_INDEX" "$TOTAL_STAGES" "$1" "$RESET"
}

say()  { printf '  %s\n' "$1"; }
step() { printf '  %s•%s %s\n' "$BLUE" "$RESET" "$1"; }
note() { printf '  %s%s%s\n' "$DIM" "$1" "$RESET"; }
warn() { printf '  %s⚠ %s%s\n' "$YELLOW" "$1" "$RESET"; }
done_line() { printf '  %s✓%s %s\n' "$GREEN" "$RESET" "$1"; }

open_url() {
  local url="$1"
  printf '  %s↗ opening%s %s\n' "$GREEN" "$RESET" "$url"
  { if   command -v wslview     >/dev/null 2>&1; then wslview "$url"
    elif command -v explorer.exe >/dev/null 2>&1; then explorer.exe "$url"
    elif command -v xdg-open    >/dev/null 2>&1; then xdg-open "$url"
    elif command -v open        >/dev/null 2>&1; then open "$url"
    else false; fi
  } >/dev/null 2>&1 || warn "couldn't open a browser, so visit it manually: $url"
}

pause() {
  printf '  %s%s%s ' "$DIM" "${1:-Press Enter to continue}" "$RESET"
  read -r _ || true
}

confirm() {
  local reply=""
  printf '  %s? %s [y/N]%s ' "$YELLOW" "$1" "$RESET"
  read -r reply || true
  [[ "$reply" =~ ^[Yy] ]]
}

ask() {
  local key="$1" prompt="$2" input s=$'\001' e=$'\002'
  read -e -r -p "  $s$BOLD$e$prompt$s$RESET$e " input || true
  printf -v "$key" '%s' "$input"
}

ask_secret() {
  local key="$1" prompt="$2" input
  printf '  %s%s%s ' "$BOLD" "$prompt" "$RESET"
  read -rs input || true
  printf '\n'
  printf -v "$key" '%s' "$input"
}

list() {
  local item
  for item in "$@"; do note "    $item"; done
}

finish() {
  _clear
  printf '\n%s%s  ✓ Done%s\n' "$BOLD" "$GREEN" "$RESET"
  (( ${#WRITTEN_SECRET[@]} )) && note "stored BUILD_LOG_TOKEN in: ${WRITTEN_SECRET[*]}"
  if (( ${#SKIPPED[@]} )); then
    printf '\n'; warn "still to do by hand:"
    for s in "${SKIPPED[@]}"; do note "  - $s"; done
  fi
  printf '\n'
}


PORTFOLIO_REPO="DelucaGit/my_portfolio_website"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECTS_FILE="$SCRIPT_DIR/../src/data/projects.ts"
NOTIFY_TEMPLATE="$SCRIPT_DIR/../templates/notify-portfolio.yml"
NOTIFY_PATH=".github/workflows/notify-portfolio.yml"
CHECK_TEMPLATE="$SCRIPT_DIR/../templates/check-portfolio-line.yml"
CHECK_PATH=".github/workflows/check-portfolio-line.yml"

repositories_with_a_build_log() {
  grep -o 'buildLog: { repository: "[^"]*"' "$PROJECTS_FILE" | sed 's/.*repository: "\(.*\)"/\1/' | sort -u
}

is_switched_on() {
  grep -qF "buildLog: { repository: \"$1\" }" "$PROJECTS_FILE"
}

has_secret() {
  gh secret list --repo "$1" 2>/dev/null | grep -q '^BUILD_LOG_TOKEN[[:space:]]'
}

has_file() {
  gh api "repos/$1/contents/$2" --jq .sha >/dev/null 2>&1
}

has_action() {
  has_file "$1" "$NOTIFY_PATH" && has_file "$1" "$CHECK_PATH"
}

is_repo_name() {
  [[ "$1" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]
}

mark() {
  if "$@"; then printf '%s✓%s' "$GREEN" "$RESET"; else printf '%s–%s' "$YELLOW" "$RESET"; fi
}

token_can_read() {
  GH_TOKEN="$1" gh api "repos/$2/pulls?state=closed&per_page=1" >/dev/null 2>&1
}

set_secret_in() {
  local repo="$1"
  if printf '%s' "$BUILD_LOG_TOKEN" | gh secret set BUILD_LOG_TOKEN --repo "$repo" >/dev/null 2>&1; then
    WRITTEN_SECRET+=("$repo")
    done_line "stored in $repo"
  else
    SKIPPED+=("store the token in $repo: gh secret set BUILD_LOG_TOKEN --repo $repo")
    warn "could not store the token in $repo"
  fi
}

copy_workflow() {
  local repo="$1" template="$2" path="$3" message="$4" content sha
  content=$(base64 < "$template" | tr -d '\n')
  sha=$(gh api "repos/$repo/contents/$path" --jq .sha 2>/dev/null || true)
  local args=(-X PUT "repos/$repo/contents/$path"
    -f message="$message"
    -f content="$content")
  [[ -n "$sha" ]] && args+=(-f sha="$sha")
  gh api "${args[@]}" >/dev/null 2>&1
}

copy_actions() {
  local repo="$1"
  if ! has_file "$repo" "$NOTIFY_PATH"; then
    copy_workflow "$repo" "$NOTIFY_TEMPLATE" "$NOTIFY_PATH" \
      "Tell the portfolio about every merged pull request" || return 1
  fi
  if ! has_file "$repo" "$CHECK_PATH"; then
    copy_workflow "$repo" "$CHECK_TEMPLATE" "$CHECK_PATH" \
      "Check that every pull request has a Portfolio line" || return 1
  fi
}

run_wizard() {

TOTAL_STAGES=6

if ! command -v gh >/dev/null 2>&1 || ! gh auth status >/dev/null 2>&1; then
  printf 'This wizard needs the GitHub CLI, logged in as the owner: run gh auth login first.\n'
  exit 1
fi

banner "Connect projects to the portfolio's build log"

stage "Choose the projects"
mapfile -t SWITCHED_ON < <(repositories_with_a_build_log)
SUGGESTED=()
if (( ${#SWITCHED_ON[@]} )); then
  say "Projects switched on in src/data/projects.ts:"
  printf '\n  %-42s %s  %s\n' "Repository" "Token" "Action"
  for repo in "${SWITCHED_ON[@]}"; do
    printf '  %-42s   %s      %s\n' "$repo" "$(mark has_secret "$repo")" "$(mark has_action "$repo")"
    if ! has_secret "$repo" || ! has_action "$repo"; then SUGGESTED+=("$repo"); fi
  done
  printf '\n'
fi
say "Which repositories do you want to connect now? Write one or more, with spaces between."
if (( ${#SUGGESTED[@]} )); then
  note "Press Enter to take the ones that are missing something: ${SUGGESTED[*]}"
fi
while true; do
  ask ANSWER "Repositories (owner/name):"
  if [[ -z "$ANSWER" ]]; then
    PROJECT_REPOS=("${SUGGESTED[@]}")
  else
    read -r -a PROJECT_REPOS <<< "$ANSWER"
  fi
  if (( ${#PROJECT_REPOS[@]} == 0 )); then
    warn "Nothing to connect. Write at least one repository."
    continue
  fi
  ALL_FOUND=1
  for repo in "${PROJECT_REPOS[@]}"; do
    if ! is_repo_name "$repo" || ! gh repo view "$repo" --json nameWithOwner >/dev/null 2>&1; then
      warn "GitHub does not know $repo, or you cannot see it."
      ALL_FOUND=0
    fi
  done
  (( ALL_FOUND )) && break
  say "Try again."
done
say "Connecting:"
list "${PROJECT_REPOS[@]}"
pause

stage "The token"
say "One token, 'Portfolio build log', sends the dispatch to the portfolio and"
say "reads the merged pull requests of every connected repository."
open_url "https://github.com/settings/personal-access-tokens"
REGENERATED=0
if confirm "Do you already have a token called 'Portfolio build log'?"; then
  if confirm "Does it already reach all of these repositories: ${PROJECT_REPOS[*]}?"; then
    done_line "no change to the token"
  else
    step "Open 'Portfolio build log' and click Edit."
    step "Under Repository access, add the ones that are missing:"
    list "${PROJECT_REPOS[@]}"
    step "Click 'Update'. The token keeps its value."
    pause "Press Enter when it is saved"
  fi
  if confirm "Do you have the token's value saved somewhere?"; then
    done_line "you can paste the saved value"
  else
    say "GitHub shows a value only once, so make a new one:"
    step "Open 'Portfolio build log' and click 'Regenerate token'. Copy the new value."
    note "The old value stops working at once, so the next stage stores the new"
    note "one in the portfolio and in every connected repository."
    REGENERATED=1
    pause "Press Enter when you have copied it"
  fi
else
  say "Click 'Generate new token' and fill in:"
  step "Token name: Portfolio build log. Resource owner: DelucaGit."
  step "Expiration: the longest you are comfortable with. Note the date."
  step "Repository access: Only select repositories, and pick all of these:"
  list "$PORTFOLIO_REPO" "${SWITCHED_ON[@]}" "${PROJECT_REPOS[@]}"
  step "Repository permissions: Contents → Read and write, Pull requests → Read-only."
  note "A fine-grained token gives every repository it picks the same permissions,"
  note "and the portfolio needs write to commit the build log."
  note "Metadata → Read-only is added by itself. Leave everything else as it is."
  step "Click 'Generate token' and copy it."
  REGENERATED=1
  pause "Press Enter when you have copied it"
fi
while true; do
  ask_secret BUILD_LOG_TOKEN "Paste the token (it is not shown):"
  CANNOT_READ=()
  for repo in "${PROJECT_REPOS[@]}"; do
    token_can_read "$BUILD_LOG_TOKEN" "$repo" || CANNOT_READ+=("$repo")
  done
  if (( ${#CANNOT_READ[@]} == 0 )); then
    done_line "the token can read all of them"
    break
  fi
  warn "The token cannot read: ${CANNOT_READ[*]}"
  say "Check its repositories and permissions on GitHub, then paste it again."
done

stage "Store the token as a secret"
if (( REGENERATED )); then
  mapfile -t STORE_IN < <(printf '%s\n' "$PORTFOLIO_REPO" "${SWITCHED_ON[@]}" "${PROJECT_REPOS[@]}" | sort -u)
  say "The value is new, so it goes everywhere:"
else
  STORE_IN=()
  for repo in "$PORTFOLIO_REPO" "${PROJECT_REPOS[@]}"; do
    has_secret "$repo" || STORE_IN+=("$repo")
  done
  say "Repositories that do not have the token yet:"
fi
if (( ${#STORE_IN[@]} == 0 )); then
  done_line "all of them have it already"
else
  list "${STORE_IN[@]}"
  if confirm "Store it in these now?"; then
    for repo in "${STORE_IN[@]}"; do set_secret_in "$repo"; done
  else
    for repo in "${STORE_IN[@]}"; do
      SKIPPED+=("store the token in $repo: gh secret set BUILD_LOG_TOKEN --repo $repo")
    done
  fi
fi
pause

stage "Copy the Actions into the projects"
say "Each project needs two workflows, whose originals are in templates/:"
say "$NOTIFY_PATH tells the portfolio to update the build log on every"
say "merged pull request, and $CHECK_PATH fails a pull request until"
say "its description has a \"Portfolio: ...\" line in Swedish, the line the build log shows."
NEW_ACTION=()
for repo in "${PROJECT_REPOS[@]}"; do
  if has_action "$repo"; then
    done_line "$repo has both already"
  else
    NEW_ACTION+=("$repo")
  fi
done
if (( ${#NEW_ACTION[@]} )); then
  say "Missing in:"
  list "${NEW_ACTION[@]}"
  note "The wizard commits it straight to each repository's default branch."
  note "If a repository wants an issue and a pull request for it, say no and copy it by hand."
  if confirm "Commit it to these now?"; then
    for repo in "${NEW_ACTION[@]}"; do
      if copy_actions "$repo"; then
        done_line "committed to $repo"
      else
        warn "GitHub refused the commit to $repo."
        note "Writing a workflow file needs the workflow scope: gh auth refresh -s workflow"
        note "That lets your gh login write workflow files from now on."
        SKIPPED+=("copy the workflows in templates/ to .github/workflows/ in $repo")
      fi
    done
  else
    for repo in "${NEW_ACTION[@]}"; do
      SKIPPED+=("copy the workflows in templates/ to .github/workflows/ in $repo")
    done
  fi
fi
pause

stage "Switch the projects on"
NOT_ON=()
for repo in "${PROJECT_REPOS[@]}"; do
  if is_switched_on "$repo"; then
    done_line "$repo is switched on in src/data/projects.ts"
  else
    NOT_ON+=("$repo")
  fi
done
if (( ${#NOT_ON[@]} )); then
  say "The portfolio only fetches projects that have a buildLog in src/data/projects.ts."
  step "Open an issue in $PORTFOLIO_REPO, and on a branch add to each project:"
  for repo in "${NOT_ON[@]}"; do
    note "    buildLog: { repository: \"$repo\" },"
    SKIPPED+=("switch $repo on in src/data/projects.ts (issue, branch, pull request)")
  done
  step "Open a pull request with 'Closes #<issue>' and merge it to main."
fi
pause "Press Enter when the change is on main, or to skip for now"

stage "Fill the build logs"
say "A manual run fetches the whole history of every switched-on project."
note "It only sees projects whose buildLog line is on main."
if confirm "Run 'Update the build log' on $PORTFOLIO_REPO now?"; then
  if gh workflow run update-build-log.yml --repo "$PORTFOLIO_REPO" >/dev/null 2>&1; then
    done_line "started the workflow"
    open_url "https://github.com/$PORTFOLIO_REPO/actions/workflows/update-build-log.yml"
    step "A run that changes the log commits 'Update build log from a manual run' to main."
  else
    warn "GitHub could not start the workflow."
    SKIPPED+=("gh workflow run update-build-log.yml --repo $PORTFOLIO_REPO")
  fi
else
  SKIPPED+=("gh workflow run update-build-log.yml --repo $PORTFOLIO_REPO")
fi
say "From now on, every merged pull request in these repositories updates the build log."
pause "Press Enter to finish"

finish
}

run_wizard "$@"; exit
