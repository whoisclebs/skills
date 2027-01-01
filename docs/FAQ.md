# Frequently asked questions

### Do I need all three clients?

No. Use the route for your agent. The plugin bundles related skills. The Skills CLI can install a single skill.

### Does installing draft-commit enable Git hooks?

No. The hooks in this repository are optional checks for people developing the marketplace. The skill gives your agent instructions for drafting a message.

### Can I use a patch without staging files?

Yes. Supply the patch explicitly and ask for a message based on that patch. Remove private data first. See the [behavior guide](testing-skills.md).

### Can an agent change files?

The current skill instructs the agent to leave files and Git state alone. The agent host controls actual permissions. Review the [skill source](../plugins/git-workflow/skills/draft-commit/SKILL.md) and your client settings.

### Why is a README available in my language but the website is not?

The website has English and Brazilian Portuguese copy. Localized guides are maintained independently. See the [translation guide](i18n/README.md).
