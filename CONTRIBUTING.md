# Contributing

## Local setup

Use Git, Python 3.10+ and a POSIX shell (Git Bash on Windows). Make sure `python3` is available on PATH. Check any existing `core.hooksPath` before replacing it.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
git config --local core.hooksPath .githooks
python3 scripts/catalog.py
python3 -m unittest discover -s tests -v
```

Hooks use the Python standard library. Catalog checks also use PyYAML.
Git does not activate repository hooks on clone. Configure each clone once.

## Add a skill

1. Choose the plugin that should install the skill. For a new bundle, create `plugins/<plugin>/plugin.json` using the existing [portable manifest](plugins/git-workflow/plugin.json) as a starting point. Add a README with a usage example and access requirements.
2. Add `plugins/<plugin>/skills/<unique-name>/SKILL.md`. Keep one copy. Do not use symlinks. Use a lowercase name with hyphens, at most 64 characters, matching its directory. Write a specific trigger in the description (up to 1,024 characters).
3. Put optional references, scripts or assets under that skill. Avoid bundling unrelated files. Keep examples synthetic and document every external dependency.
4. Exercise the intended task, a near miss and a failure case in a disposable project. Include the observed outcomes in the PR.
5. Bump [VERSION](VERSION) for any change under `plugins/`. Then rebuild and check the catalogs.

```sh
python3 scripts/catalog.py --write
python3 scripts/catalog.py
python3 -m unittest discover -s tests -v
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

The `commit-msg` hook checks the subject. The `pre-push` hook checks every outgoing commit, including the history of new branches. Rebase your branch on the latest main before merging. Check the range locally with the following commands.

```sh
git fetch origin main
python3 scripts/commits.py range origin/main HEAD
python3 scripts/catalog.py --base origin/main
```

CI checks the PR title, commits, catalog, unit tests, workflow syntax, Trivy results and installations with all three clients. For local smoke tests, install the CLI versions listed in [CI](.github/workflows/ci.yml) and run `bash scripts/compatibility.sh`. Review the plugin contents first.

## Releases

The entire catalog shares one stable `X.Y.Z` version. Use a patch for corrections, a minor for additive skills, and a major for incompatible changes. Choose a version higher than the current main branch. Documentation and CI changes outside `plugins/` can keep the current version.

After the checks pass on main, Actions creates the tag and GitHub Release with generated notes for a new version. Use clear PR titles because GitHub includes them in the notes. Existing releases are skipped. A tag without a release stops publication for review. To retry a failed publication after resolving the cause, run the CI workflow on main. No personal access token is needed.
