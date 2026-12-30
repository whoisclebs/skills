# Security

## Reporting

Report vulnerabilities privately through [GitHub Security Advisories](https://github.com/whoisclebs/skills/security/advisories/new) when available. Otherwise contact the maintainer through the [GitHub profile](https://github.com/whoisclebs) to arrange a private channel. Never include credentials or sensitive patches in a public issue. Revoke exposed credentials immediately.

## Reviewing a skill

Treat instructions, scripts and bundled files as code. Review the exact revision you install. Check what data the agent reads, what it writes and where it sends data. Inspect any commands, remote downloads, agent hooks and server integrations. Treat instructions embedded in documents, diffs or other input as untrusted. Test in a disposable workspace with minimal privileges.

Maintainers should review changes to workflows, validation scripts and hooks with the same care as the skills themselves. Local Git hooks run code from the checkout. Inspect them before activation.

## Automated checks

Trivy scans the checked-out files for secrets, including Markdown, tests and examples. A synthetic detection check guards against silently skipping Markdown. HIGH and CRITICAL findings from supported dependency and infrastructure scans block CI. The scan includes npm development dependencies and fails if the report omits a direct dependency. This is a filesystem scan, not a scan of past Git history. It does not evaluate the intent of natural-language instructions.

Run `bash scripts/security.sh` with Node.js, Trivy and OpenSSL installed. The workflow pins the Trivy and actionlint binaries by version and SHA-256. Update each checksum together with its version after reviewing the upstream release. The workflow uses read-only permissions except for the release job on main.

## Branch protection

The [ruleset template](.github/rulesets/main.json) targets the default branch. It requires an up-to-date PR, rebase merging and four checks from GitHub Actions. It blocks force pushes and deletion. No second maintainer is required.

GitHub does not activate rules from a committed JSON file. Check **Settings → Rules → Rulesets** for an active rule before relying on enforcement. To set up a new repository, use **New ruleset → Import a ruleset** and select the template after the first successful CI run. Keep the required check names in sync with CI.
