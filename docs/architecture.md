# From one skill to three clients

| Change | Edit here | Verify |
| --- | --- | --- |
| Agent behavior | `plugins/<plugin>/skills/<skill>/SKILL.md` | [Behavior checks](testing-skills.md) |
| Plugin metadata | `plugins/<plugin>/plugin.json` | Run `npm run catalog:build` and review the diff |
| Website examples and bilingual text | [site/texts.json](../site/texts.json) | Run `node site/build.js` and check the English and Portuguese pages |
| Package version | Release Please pull request | Review [release instructions](../CONTRIBUTING.md#releases) |

[The generator](../scripts/catalog.js) reads the portable manifests and shared version. It writes [Claude Code](../.claude-plugin/marketplace.json), [Codex](../.agents/plugins/marketplace.json) and [Skills CLI](../skills.sh.json) catalogs plus Claude plugin metadata. Keep one source of instructions per skill.

The [website builder](../site/build.js) reads the plugin directories directly. Adding a skill does not require a manual site route. Website text and README translations are independent.

A successful catalog check means that metadata is consistent. The [client smoke tests](../scripts/compatibility.sh) check discovery and installation. Neither check establishes whether the skill responds appropriately to a prompt.
