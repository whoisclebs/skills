#!/usr/bin/env bash
set -euo pipefail

# Run with disposable user profiles. Do not modify the developer's installed plugins.
home=$(mktemp -d "${RUNNER_TEMP:-/tmp}/skills.XXXXXXXX")
trap 'rm -rf "$home"' EXIT
export CODEX_HOME="$home/codex" CLAUDE_CONFIG_DIR="$home/claude"
mkdir -p "$CODEX_HOME" "$CLAUDE_CONFIG_DIR"
claude plugin validate .
claude plugin marketplace add "$PWD"
codex plugin marketplace add "$PWD"
skills add . --list | tee "$home/available"
repo=$PWD
mkdir "$home/project"
(
  cd "$home/project"
  HOME="$home" skills add "$repo" --skill '*' --agent codex --copy --yes
)
for path in plugins/*; do
  plugin="${path##*/}@whoisclebs-skills"
  claude plugin validate "$path"
  claude plugin install "$plugin"
  codex plugin add "$plugin"
  for skill in "$path"/skills/*; do
    grep -F -- "${skill##*/}" "$home/available" >/dev/null
    cmp "$skill/SKILL.md" "$home/project/.agents/skills/${skill##*/}/SKILL.md"
  done
done
