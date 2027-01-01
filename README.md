# whoisclebs skills

[![CI](https://github.com/whoisclebs/skills/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/whoisclebs/skills/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/whoisclebs/skills)](https://github.com/whoisclebs/skills/releases/latest)

Install a plugin in **Claude Code** or **Codex**, or pick individual skills with the **Vercel Skills CLI**. Each client reads the same instructions.

| Skill | What it does | Plugin |
| --- | --- | --- |
| [draft-commit](plugins/git-workflow/skills/draft-commit/SKILL.md) | Turns a staged diff into a Conventional Commit message and suggests a split for unrelated changes. | [git-workflow](plugins/git-workflow) |

## Install

Choose one route per agent to avoid loading the same skill twice. These commands install directly from this repository.

### Claude Code

```sh
claude plugin marketplace add whoisclebs/skills
claude plugin install git-workflow@whoisclebs-skills
```

### Codex

```sh
codex plugin marketplace add whoisclebs/skills
codex plugin add git-workflow@whoisclebs-skills
```

### Vercel Skills CLI

```sh
npx skills add whoisclebs/skills --list
npx skills add whoisclebs/skills --skill draft-commit
```

To pin the initial release, use `whoisclebs/skills@v0.1.0` as the source in the Skills CLI.

## Try it

Stage a change, then ask your agent for a message.

> Draft a Conventional Commit from the staged changes. Suggest a split if the diff mixes unrelated work.

For a retry bug, a response might be `fix(retry): prevent duplicate delivery after a timeout`.
The skill only drafts text. The contributor hooks below are separate.

## Website

[skills.whoisclebs.com](https://skills.whoisclebs.com) lists the skills in Portuguese and English and gives each one its own page. The pages are static, built by [`site/build.js`](site/build.js) with no framework. The skills come from [`plugins`](plugins), so a new `SKILL.md` appears on its own. To show a shorter text, a Portuguese one, the problem it solves or examples, add them to [`site/texts.json`](site/texts.json); without them, the page uses the description in `SKILL.md`.

The header, menu, contact dialog and footer are not in this repository. The site is a microfrontend of [whoisclebs.com](https://github.com/whoisclebs/whoisclebs.com), which publishes them, and [`site/worker.js`](site/worker.js) adds them to each page through a service binding. A change there shows up here without a deploy. If that site does not answer, the pages open with plain links instead.

```sh
node site/build.js
npx wrangler@4 dev --config site/wrangler.jsonc
```

To see the header and footer locally, also run `npm run build && npm run preview` in a clone of whoisclebs.com.

Cloudflare Workers Builds publishes it on each push to `main`.

## Contribute

Use Node.js 24 and npm for development. Review the [Git hooks](.githooks) before enabling them in your clone.

```sh
npm ci --ignore-scripts
npm run hooks
npm run check
```

Read the [contributor guide](CONTRIBUTING.md) for adding skills, regenerating the three indexes, running checks and cutting a release. Review the [security policy](SECURITY.md) before shipping scripts or external integrations.
