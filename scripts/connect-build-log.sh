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
ENV_FILE="${ENV_FILE:-.env}"
WRITTEN_ENV=()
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
  printf '  captures the values you copy back. Stop any time with Ctrl-C and re-run\n'
  printf '  later, since it remembers values already saved.%s\n' "$RESET"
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
  printf '  %s? %s [y/N] ' "$YELLOW" "$1"
  read -r reply || true
  [[ "$reply" =~ ^[Yy] ]]
}

_existing() {
  [[ -f "$ENV_FILE" ]] || return 1
  local line value sq="'\\''"; line=$(grep -E "^${1}=" "$ENV_FILE" | tail -n1) || return 1
  value="${line#*=}"
  if [[ "$value" == \'*\' ]]; then value="${value:1:${#value}-2}"; value="${value//"$sq"/\'}"
  elif [[ "$value" == \"*\" ]]; then
    value="${value:1:${#value}-2}"
    [[ "$value" == *[\\\$\"]* ]] && return 1
  fi
  printf '%s' "$value"
}

ask() {
  local key="$1" prompt="$2" current input s=$'\001' e=$'\002' p rc=0
  current=$(_existing "$key" || true)
  p="  $s$BOLD$e$prompt$s$RESET$e "
  [[ -n "$current" ]] && p+="$s$DIM$e[Enter keeps current]$s$RESET$e "
  read -e -r -p "$p" input || rc=1
  if (( rc )) && [[ -z "$input" ]]; then return 1; fi
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

ask_secret() {
  local key="$1" prompt="$2" current input rc=0
  current=$(_existing "$key" || true)
  if [[ -n "$current" ]]; then
    printf '  %s%s%s %s[Enter keeps current]%s ' "$BOLD" "$prompt" "$RESET" "$DIM" "$RESET"
  else
    printf '  %s%s%s ' "$BOLD" "$prompt" "$RESET"
  fi
  read -rs input || rc=1
  printf '\n'
  if (( rc )) && [[ -z "$input" ]]; then return 1; fi
  [[ -z "$input" && -n "$current" ]] && input="$current"
  printf -v "$key" '%s' "$input"
}

write_env() {
  local key="$1" value="$2" tmp sq="'\\''"
  [[ -e "$ENV_FILE" ]] || (umask 077 && : > "$ENV_FILE")
  tmp=$(mktemp)
  grep -vE "^${key}=" "$ENV_FILE" > "$tmp" || true
  printf "%s='%s'\n" "$key" "${value//\'/$sq}" >> "$tmp"
  cat "$tmp" > "$ENV_FILE"
  rm -f "$tmp"
  printf -v "$key" '%s' "$value"
  WRITTEN_ENV+=("$key")
  printf '  %s✓ wrote%s %s → %s\n' "$GREEN" "$RESET" "$key" "$ENV_FILE"
}

set_secret() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if printf '%s' "$value" | gh secret set "$name" >/dev/null 2>&1; then
      WRITTEN_SECRET+=("$name")
      printf '  %s✓ set%s GitHub secret %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("GitHub secret $name (set it manually: gh secret set $name)")
  warn "skipped GitHub secret $name: gh not ready; set it later"
}

set_var() {
  local name="$1" value="$2"
  if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
    if gh variable set "$name" --body "$value" >/dev/null 2>&1; then
      printf '  %s✓ set%s GitHub variable %s\n' "$GREEN" "$RESET" "$name"
      return
    fi
  fi
  SKIPPED+=("GitHub variable $name")
  warn "skipped GitHub variable $name, gh not ready; set it later"
}

finish() {
  _clear
  printf '\n%s%s  ✓ Setup complete%s\n' "$BOLD" "$GREEN" "$RESET"
  (( ${#WRITTEN_ENV[@]} ))    && note "wrote ${#WRITTEN_ENV[@]} value(s) to $ENV_FILE: ${WRITTEN_ENV[*]}"
  (( ${#WRITTEN_SECRET[@]} )) && note "set ${#WRITTEN_SECRET[@]} GitHub secret(s): ${WRITTEN_SECRET[*]}"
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

repositories_with_a_build_log() {
  grep -o 'buildLog: { repository: "[^"]*"' "$PROJECTS_FILE" | sed 's/.*repository: "\(.*\)"/\1/'
}

set_secret_in() {
  local repo="$1" name="$2" value="$3"
  if printf '%s' "$value" | gh secret set "$name" --repo "$repo" >/dev/null 2>&1; then
    WRITTEN_SECRET+=("$name in $repo")
    printf '  %s✓ set%s %s in %s\n' "$GREEN" "$RESET" "$name" "$repo"
  else
    SKIPPED+=("secret $name in $repo (gh secret set $name --repo $repo)")
    warn "could not set $name in $repo"
  fi
}

copy_notify_workflow() {
  local repo="$1" content sha
  content=$(base64 < "$NOTIFY_TEMPLATE" | tr -d '\n')
  sha=$(gh api "repos/$repo/contents/$NOTIFY_PATH" --jq .sha 2>/dev/null || true)
  local args=(-X PUT "repos/$repo/contents/$NOTIFY_PATH"
    -f message="Tell the portfolio about every merged pull request"
    -f content="$content")
  [[ -n "$sha" ]] && args+=(-f sha="$sha")
  gh api "${args[@]}" >/dev/null
}

run_wizard() {

TOTAL_STAGES=6

if ! command -v gh >/dev/null 2>&1 || ! gh auth status >/dev/null 2>&1; then
  printf 'This wizard needs the GitHub CLI, logged in as the owner: run gh auth login first.\n'
  exit 1
fi

banner "Connect a project to the portfolio's build log"

stage "Choose the project"
say "Which repository should get a build log on its case page?"
say "Already connected: $(repositories_with_a_build_log | tr '\n' ' ')"
while true; do
  ask PROJECT_REPO "Repository (owner/name, e.g. DelucaGit/UniClean-Website):"
  if gh repo view "$PROJECT_REPO" --json nameWithOwner >/dev/null 2>&1; then
    break
  fi
  warn "GitHub does not know $PROJECT_REPO, or you cannot see it. Try again."
done
CONNECTED_REPOS=$( { repositories_with_a_build_log; printf '%s\n' "$PROJECT_REPO"; } | sort -u)

stage "Fine-grained token"
say "One token does two jobs: it sends the dispatch to the portfolio and reads"
say "the merged pull requests of every connected repository, private ones too."
open_url "https://github.com/settings/personal-access-tokens"
say "If a token called 'Portfolio build log' is already in the list:"
step "Open it, click Edit, and add $PROJECT_REPO under Repository access. Save."
step "Its value is shown only once, so click 'Regenerate token' and copy the new value."
note "The next stage stores the new value everywhere, so the old one can go."
say "Otherwise click 'Generate new token' and fill in:"
step "Token name: Portfolio build log. Resource owner: DelucaGit."
step "Expiration: the longest you are comfortable with. Note the date."
step "Repository access: Only select repositories, and pick all of these:"
note "    $PORTFOLIO_REPO"
while IFS= read -r repo; do note "    $repo"; done <<< "$CONNECTED_REPOS"
step "Repository permissions: Contents → Read and write, Pull requests → Read-only."
note "Metadata → Read-only is added by itself. Leave everything else as it is."
step "Click 'Generate token' and copy it."
while true; do
  ask_secret BUILD_LOG_TOKEN "Paste the token:"
  if GH_TOKEN="$BUILD_LOG_TOKEN" gh api "repos/$PROJECT_REPO/pulls?state=closed&per_page=1" >/dev/null 2>&1; then
    printf '  %s✓ the token can read%s %s\n' "$GREEN" "$RESET" "$PROJECT_REPO"
    break
  fi
  warn "The token cannot read the pull requests of $PROJECT_REPO. Check its repositories and permissions, then paste it again."
done

stage "Store the token as a secret"
say "BUILD_LOG_TOKEN is stored in the portfolio and in every connected repository:"
note "    $PORTFOLIO_REPO"
while IFS= read -r repo; do note "    $repo"; done <<< "$CONNECTED_REPOS"
if confirm "Store it in all of them now?"; then
  set_secret_in "$PORTFOLIO_REPO" BUILD_LOG_TOKEN "$BUILD_LOG_TOKEN"
  while IFS= read -r repo; do
    set_secret_in "$repo" BUILD_LOG_TOKEN "$BUILD_LOG_TOKEN"
  done <<< "$CONNECTED_REPOS"
else
  SKIPPED+=("BUILD_LOG_TOKEN in $PORTFOLIO_REPO and the connected repositories")
fi
pause "Press Enter to continue"

stage "Copy the Action into $PROJECT_REPO"
say "The project needs $NOTIFY_PATH: on every merged pull request it tells the"
say "portfolio to update the build log. This repository keeps the original in"
say "templates/notify-portfolio.yml."
note "The wizard can commit it straight to the default branch of $PROJECT_REPO."
note "If that repository wants an issue and a pull request for it, say no and copy it by hand."
if confirm "Commit $NOTIFY_PATH to $PROJECT_REPO now?"; then
  if copy_notify_workflow "$PROJECT_REPO"; then
    printf '  %s✓ committed%s %s to %s\n' "$GREEN" "$RESET" "$NOTIFY_PATH" "$PROJECT_REPO"
  else
    warn "GitHub refused the commit. Writing a workflow file needs the workflow scope:"
    note "    gh auth refresh -s workflow"
    SKIPPED+=("copy templates/notify-portfolio.yml to $NOTIFY_PATH in $PROJECT_REPO")
  fi
else
  SKIPPED+=("copy templates/notify-portfolio.yml to $NOTIFY_PATH in $PROJECT_REPO")
fi
pause "Press Enter to continue"

stage "Switch the project on"
if grep -q "buildLog: { repository: \"$PROJECT_REPO\" }" "$PROJECTS_FILE"; then
  printf '  %s✓ already switched on%s in src/data/projects.ts\n' "$GREEN" "$RESET"
else
  say "The portfolio only fetches projects that have a buildLog in src/data/projects.ts."
  step "Open an issue in $PORTFOLIO_REPO: 'Show the build log for <project>'."
  step "On a branch, add this line to the project in src/data/projects.ts:"
  note "    buildLog: { repository: \"$PROJECT_REPO\" },"
  step "Open a pull request with 'Closes #<issue>' and merge it to main."
  SKIPPED+=("switch $PROJECT_REPO on in src/data/projects.ts (issue, branch, pull request)")
fi
pause "Press Enter when the change is on main, or to skip for now"

stage "Try the whole chain"
say "The dispatch only reaches workflows on main. Once update-build-log.yml and"
say "the buildLog line are on main, a manual run fetches the whole history."
if confirm "Run 'Update the build log' on $PORTFOLIO_REPO now?"; then
  if gh workflow run update-build-log.yml --repo "$PORTFOLIO_REPO" >/dev/null 2>&1; then
    printf '  %s✓ started%s the workflow\n' "$GREEN" "$RESET"
    open_url "https://github.com/$PORTFOLIO_REPO/actions/workflows/update-build-log.yml"
    step "A run that changes the log commits 'Update build log from a manual run' to main."
  else
    warn "GitHub could not start the workflow. Is update-build-log.yml on main yet?"
    SKIPPED+=("gh workflow run update-build-log.yml --repo $PORTFOLIO_REPO")
  fi
else
  SKIPPED+=("gh workflow run update-build-log.yml --repo $PORTFOLIO_REPO")
fi
say "From now on, every merged pull request in $PROJECT_REPO updates the build log."
pause "Press Enter to finish"

finish
}

run_wizard "$@"; exit
