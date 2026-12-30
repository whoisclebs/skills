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

trivy fs --scanners secret --secret-config trivy-secret.yaml \
  --skip-dirs .git --exit-code 1 --no-progress .
trivy fs --scanners vuln,misconfig --severity HIGH,CRITICAL \
  --skip-dirs .git --exit-code 1 --no-progress .
