# Boring code

Make a coding agent plan and test before it writes code. `boring-code` does the whole
task and picks the stages it needs. Each stage is also a command, for when you want only
that part. In our tests, tasks took close to twice the time, so do not use it for
one-line changes.

```text
requirements → modeling → architecture → reliability → testing → construction → release
                                                          ↑
                              something fails → debugging ┘
```

## Install

You install one thing, `boring-code`, and its commands come with it. In Claude Code, run

```text
/plugin install boring-code --marketplace whoisclebs/skills
```

With the Vercel Skills CLI, run

```sh
npx skills add whoisclebs/skills/plugins/boring-code --skill "*"
```

See the [marketplace guide](https://github.com/whoisclebs/skills#install) for Codex.

## Try it

> Write the webhook that marks an order as paid and emails the receipt. The provider
> can send the same event twice.

Expect a test that delivers the event twice, an order that is paid once, and no
database connection held while the email is sent. A request to rename a button label
should not activate any of these skills.

## Commands

| Command | Question it answers | Ideas behind it |
| --- | --- | --- |
| [boring-code](skills/boring-code/SKILL.md) | Which stages does this task need, and is each one done? | One small step at a time, with a condition to go on |
| [boring-requirements](skills/boring-requirements/SKILL.md) | What has to be true, and what is there today? | Questioning the premise, Chesterton's fence, subtraction |
| [boring-modeling](skills/boring-modeling/SKILL.md) | What are the facts, and what must never exist? | Data first, illegal states |
| [boring-architecture](skills/boring-architecture/SKILL.md) | Which module hides which decision? | Deep modules, locality, rule of three, connascence, Hyrum's law |
| [boring-reliability](skills/boring-reliability/SKILL.md) | What if it happens twice, late, never, or at the same time? | Idempotency, partial failure, limits |
| [boring-testing](skills/boring-testing/SKILL.md) | How will we know? | Testing behaviour, characterization tests, invariants |
| [boring-construction](skills/boring-construction/SKILL.md) | What is the smallest slice that passes? | Parse, don't validate; kinds of error; tidy first |
| [boring-release](skills/boring-release/SKILL.md) | How does it go live, and how does it come back? | Expand and contract, proof at runtime |
| [boring-debugging](skills/boring-debugging/SKILL.md) | What is the cause? | Scientific debugging |

## Access

Requires read access to the project, and write access if you ask for changes. The flow
adds tests to your test suite and runs your project's own checks.

`boring-construction` bundles a [scan](skills/boring-construction/scripts/scan.mjs). It
reads the Git diff and the changed files, prints possible mistakes and changes nothing. It
needs Git and Node.js 18 or later, has no dependencies and makes no network requests. The
skills still work without it. No credentials, MCP servers or external services are required.
Each command above links to its instructions. Inspect them before enabling the plugin.
