<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/skills-dark.svg">
    <img src="docs/assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><strong>English</strong> · <a href="README.pt-BR.md">Português</a> · <a href="docs/i18n/README.zh-CN.md">简体中文</a> · <a href="docs/i18n/README.ja.md">日本語</a> · <a href="docs/i18n/README.es.md">Español</a> · <a href="docs/i18n/README.ru.md">Русский</a> · <a href="docs/i18n/README.ko.md">한국어</a></p>

<p align="center">
  <strong>Agent skills for everyday development tasks.</strong><br>
  Claude Code · Codex · Vercel Skills CLI
</p>

<p align="center">
  <a href="https://github.com/whoisclebs/skills/actions/workflows/ci.yml"><img src="https://github.com/whoisclebs/skills/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/whoisclebs/skills/releases/latest"><img src="https://img.shields.io/github/v/release/whoisclebs/skills" alt="Release"></a>
</p>

<p align="center">
  <a href="https://skills.whoisclebs.com/en/">Browse skills</a> · <a href="#install">Install</a> · <a href="#contribute">Contribute</a>
</p>

## Skills

| Skill | Ask for it when you want to |
| --- | --- |
| [boring-code](https://skills.whoisclebs.com/en/boring-code/) | Have the agent plan and test before it writes code. You can also call [each stage](plugins/boring-code/README.md#commands) on its own. |
| [draft-commit](https://skills.whoisclebs.com/en/draft-commit/) | Get the commit message for what you have staged. |

You install only `boring-code`. Its commands come with it: `npx skills add whoisclebs/skills/plugins/boring-code --skill "*"`.

## Try draft-commit

You fixed duplicate notifications and updated the installation guide. Both changes are staged. Ask your agent:

> Read the staged diff. Draft a Conventional Commit message and suggest a split if the changes are unrelated.

One possible response:

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

[draft-commit](https://skills.whoisclebs.com/en/draft-commit/) asks the agent to suggest the split while leaving your files, index and history untouched. With nothing staged, it should say so and stop. You can also supply a patch directly.

[Read the instructions](plugins/git-workflow/skills/draft-commit/SKILL.md) · [Explore the git-workflow plugin](plugins/git-workflow/README.md)

## Install

Choose one route per agent to avoid loading the same skill twice. Claude Code and Codex install a plugin. The Vercel Skills CLI lets you select a single skill.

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

## Contribute

| Want to… | Start here |
| --- | --- |
| Suggest a skill | [Describe one repeated task](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) with an example request and the outcome you want. |
| Improve an existing skill | [Report a missed or unexpected trigger](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) with synthetic inputs. |
| Help without writing code | Review the [English and Portuguese copy](site/texts.json) or try a [first issue](https://github.com/whoisclebs/skills/contribute). |
| Submit a plugin | Follow the [contributor guide](CONTRIBUTING.md) and record [three behavior checks](docs/testing-skills.md). |

For setup problems, see [support](SUPPORT.md). Report sensitive findings privately using the [security policy](SECURITY.md).

[FAQ](docs/FAQ.md) · [Roadmap](ROADMAP.md) · [How the catalog works](docs/architecture.md) · [Project decisions](GOVERNANCE.md) · [Release history](CHANGELOG.md) · [Translation guide](docs/i18n/README.md)

## Develop locally

Use Node.js 24 and npm. End users can skip this step.

```sh
npm ci --ignore-scripts
npm run check
```

Review the [optional Git hooks](.githooks) before enabling them with `npm run hooks`. Run `npm run catalog:build` after changing plugin metadata and commit the generated files.

## Website

[skills.whoisclebs.com](https://skills.whoisclebs.com) lists the skills in Portuguese and English and gives each one its own page. The pages are static, built by [`site/build.js`](site/build.js) with no framework. The skills come from [`plugins`](plugins), so a new `SKILL.md` appears on its own. To show a shorter text, a Portuguese one, the problem it solves or examples, add them to [`site/texts.json`](site/texts.json); without them, the page uses the description in `SKILL.md`.

Agents can find the skills from the domain alone: `/.well-known/agent-skills/index.json` lists the name, the description, the address to download each skill and its hash, as in the [Agent Skills discovery draft](https://github.com/cloudflare/agent-skills-discovery-rfc). A skill that is only a `SKILL.md` is served as that file; one with scripts, references or assets goes as a `.tar.gz` of its folder.

The header, menu, contact dialog and footer are not in this repository. The site is a microfrontend of [whoisclebs.com](https://github.com/whoisclebs/whoisclebs.com), which publishes them, and [`site/worker.js`](site/worker.js) adds them to each page through a service binding. A change there shows up here without a deploy. If that site does not answer, the pages open with plain links instead.

```sh
node site/build.js
npx wrangler@4 dev --config site/wrangler.jsonc
```

To see the header and footer locally, also run `npm run build && npm run preview` in a clone of whoisclebs.com.

Cloudflare Workers Builds publishes it on each push to `main`.
