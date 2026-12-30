#!/usr/bin/env bash
set -euo pipefail

# Verify the scanner can actually see SKILL.md. Use a fresh, synthetic
# token-shaped string outside the checkout and never print its value.
probe=$(mktemp -d)
trap 'rm -rf "$probe"' EXIT
printf 'ghp_%s\n' "$(openssl rand -hex 18)" > "$probe/SKILL.md"
status=0
trivy fs --scanners secret --secret-config trivy-secret.yaml \
  --exit-code 42 --quiet "$probe" > /dev/null || status=$?
if [[ "$status" != 42 ]]; then
  echo "Trivy failed the Markdown detection check (exit $status)" >&2
  exit 1
fi

# Inspect the lockfile, including the tools used by hooks and CI.
scope=(--skip-dirs .git --skip-dirs node_modules --include-dev-deps --no-progress)
trivy fs "${scope[@]}" --scanners secret --secret-config trivy-secret.yaml --exit-code 1 .
trivy fs "${scope[@]}" --scanners vuln,misconfig --severity HIGH,CRITICAL \
  --exit-code 1 --format json --list-all-pkgs --output "$probe/report.json" . || {
    if [[ -s "$probe/report.json" ]]; then
      trivy convert --format table "$probe/report.json"
    fi
    exit 1
  }
node scripts/check-scan.js "$probe/report.json"
