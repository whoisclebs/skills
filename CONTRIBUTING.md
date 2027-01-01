# Contributing

## Find a first contribution

Start with [good first issues](https://github.com/whoisclebs/skills/contribute), a [translation](docs/i18n/README.md) or a [behavior check](docs/testing-skills.md). Look for an active PR and comment before starting. A clear reproduction is useful even when you cannot submit a fix.

For a new idea, [propose the task](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) with a realistic prompt, expected output and a case that should stay outside its scope. See [how proposals are reviewed](GOVERNANCE.md).

## Local setup

Use Git, [Node.js 24](.nvmrc), npm and a POSIX shell (Git Bash on Windows).
The tooling runs directly as JavaScript ES modules without a build step.
Check your existing `core.hooksPath` before enabling the repository hooks.

```sh
npm ci --ignore-scripts
npm run hooks
npm run check
```

Git does not enable hooks on clone. The setup command configures only this
checkout. If you already enabled these hooks, update dependencies with
`npm ci --ignore-scripts` after switching to this version.

`npm run check` validates the catalog with Ajv and runs the Node.js test suite.
The hooks and CI use [the same Commitlint rules](commitlint.config.js).

## Add a skill

1. Choose the plugin that should install the skill. For a new bundle, create `plugins/<plugin>/plugin.json` using the existing [portable manifest](plugins/git-workflow/plugin.json) as a starting point. Add a README with a usage example and access requirements.
2. Add `plugins/<plugin>/skills/<unique-name>/SKILL.md`. Keep one copy. Do not use symlinks. Use a lowercase name with hyphens, at most 64 characters, matching its directory. Write a specific trigger in the description (up to 1,024 characters).
3. Put optional references, scripts or assets under that skill. Avoid bundling unrelated files. Keep examples synthetic and document every external dependency.
4. Exercise the intended task, a near miss and a failure case in a disposable project. Include the observed outcomes in the PR.
5. Keep the existing [VERSION](VERSION). Rebuild the catalogs, then run the checks.

```sh
npm run catalog:build
npm run check
git diff --check
```

A minimal skill starts like this (place it in a folder named `review-migrations`).

```markdown
---
name: review-migrations
description: Review SQL migrations for risky table rewrites when the user asks for a migration review.
---

Read the supplied migration without running it. Report affected tables,
evidence and safer alternatives. Identify any unknown database version.
```

The generator uses each portable `plugin.json` and the shared `VERSION`. It synchronizes the Claude plugin manifests, `.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json` and `skills.sh.json`. Commit all generated changes. CI checks for drift.

## Commit and review

Create a feature branch. Use the same convention for each commit subject and PR title.

```text
feat(git): add staged change summaries
fix(draft-commit): handle an empty index
feat(git)!: rename the commit drafting skill
```

Allowed types are `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` and `test`. A lowercase scope and `!` are optional. Keep the subject within 100 characters, without a final period. Explain breaking changes and migration steps in a `BREAKING CHANGE:` footer.

The `commit-msg` hook checks the subject. The `pre-push` hook and CI skip merge commits when checking ranges. They still validate ordinary commits on merged branches, including the history of new branches. Rebase your branch on the latest main before merging. Check the range locally with the following commands.

```sh
git fetch origin main
npm run commits -- range origin/main HEAD
```

CI checks the PR title, commits, catalog, unit tests, workflow syntax, Trivy results and installations with all three clients. For local smoke tests, install the CLI versions listed in [CI](.github/workflows/ci.yml) and run `bash scripts/compatibility.sh`. Review the plugin contents first.

## Releases

All plugins share a version. After the four checks pass on `main`, [Release Please](https://github.com/googleapis/release-please-action) prepares a release PR from the commits since the last tag. Use `fix` for a patch, `feat` for a minor release and `!` or a `BREAKING CHANGE:` footer for a major release. A tooling-only `chore` does not trigger a release.

Review the proposed [changelog](CHANGELOG.md), `VERSION`, both plugin manifest formats and `.release-please-manifest.json` together. Merge the release PR to publish the GitHub Release and tag once CI passes on main. The workflow uses the repository token. No npm package is published.

GitHub must allow Actions to create pull requests. For a new setup, check
**Settings → Actions → General → Workflow permissions**. If a release PR
shows **Approve workflows to run**, review the changes before approving CI.
To retry after updating settings, run CI against `main`.
