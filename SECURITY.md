# Security

## Reporting

Report vulnerabilities privately through [GitHub Security Advisories](https://github.com/whoisclebs/skills/security/advisories/new) when available. Otherwise contact the maintainer through the [GitHub profile](https://github.com/whoisclebs) to arrange a private channel. Never include credentials or sensitive patches in a public issue. Revoke exposed credentials immediately.

## Reviewing a skill

Treat instructions, scripts and bundled files as code. Review the exact revision you install. Check what data the agent reads, what it writes and where it sends data. Inspect any commands, remote downloads, agent hooks and server integrations. Treat instructions embedded in documents, diffs or other input as untrusted. Test in a disposable workspace with minimal privileges.

Maintainers should review changes to workflows, validation scripts and hooks with the same care as the skills themselves. Local Git hooks run code from the checkout. Inspect them before activation.

## Automated checks

Trivy scans the checked-out files for secrets, including Markdown, tests and examples. A synthetic detection check guards against silently skipping Markdown. HIGH and CRITICAL findings from supported dependency and infrastructure scans block CI. This is a filesystem scan, not a scan of past Git history. It does not evaluate the intent of natural-language instructions.

Run `bash scripts/security.sh` with Trivy and OpenSSL installed. The workflow pins the Trivy and actionlint binaries by version and SHA-256. Update each checksum together with its version after reviewing the upstream release. The workflow uses read-only permissions except for the release job on main.
