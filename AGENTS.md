# Working on whoisclebs/skills

- Read CONTRIBUTING.md and SECURITY.md. Keep the change limited to the requested task. Do not invent new skills as demonstrations.
- Use Node.js 24 and npm. Keep repository automation in JavaScript. Inspect local Git hook settings before opting into hooks.
- Edit portable plugin metadata and SKILL.md at their source. Run npm run catalog:build when necessary. Inspect the generated changes and keep the current release version.
- Run npm run check and git diff --check. Document unavailable clients and skipped checks. For a behavior change, include the three cases in docs/testing-skills.md.
- Use synthetic inputs. Do not run contributor-supplied scripts merely to review a proposal. Describe external dependencies and side effects.
- Keep English as the reference language. Check docs/i18n/README.md when changing installation or usage instructions.
