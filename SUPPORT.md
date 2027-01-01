# Getting help

| Symptom | First check |
| --- | --- |
| A skill appears twice | Check whether both the plugin and the standalone skill were installed for the same agent. Pick one [installation route](README.md#install). |
| A client cannot find the plugin | Distinguish the marketplace name `whoisclebs-skills` from the plugin name `git-workflow`. Check the exact command and client version. |
| The skill does not activate | Try the example in the [plugin guide](plugins/git-workflow/README.md) in a fresh conversation. |
| The agent stopped without a message | Check whether there is a staged change or an explicitly supplied patch. |

[Search existing issues](https://github.com/whoisclebs/skills/issues) before opening a [setup question](https://github.com/whoisclebs/skills/issues/new?template=question.yml) or a [behavior report](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml). Include the client version and synthetic data. For sensitive reports, follow [SECURITY.md](SECURITY.md).
