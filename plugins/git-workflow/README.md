# Git workflow

Draft a Conventional Commit from staged changes. The skill reads a diff or a
patch you provide and proposes a message. It asks the agent to leave the index
and working tree untouched. It does not install Git hooks.

## Install

In Claude Code, run

```text
/plugin install git-workflow --marketplace whoisclebs/skills
```

See the [marketplace guide](https://github.com/whoisclebs/skills#install)
for Codex and the Vercel Skills CLI.

## Try it

> Draft a Conventional Commit from the staged changes. If they cover more than
> one independent task, suggest a split.

For a fix that prevents duplicate notifications, expect a result like
`fix(notifications): avoid duplicate delivery on retry`. Without staged changes
or an explicit patch, the skill should stop and explain what is missing.

## Access

Requires read access to the staged Git diff, or a supplied patch. No bundled
executables, credentials, MCP servers or external services are required.
Inspect the [instructions](skills/draft-commit/SKILL.md) before enabling it.
