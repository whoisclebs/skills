# Translate the quick start

The [English README](../../README.md) is the reference. The Brazilian Portuguese guide is at the repository root. The other five translations live here. Each covers installation, the same trial request and ways to contribute. The website maintains its own English and Portuguese copy.

1. Read the English section from **Try draft-commit** through **Install**. Translate the intent of the prompt, preserving skill IDs, commands and sample commit subjects.
2. Review the language switcher and relative links from the translated file's directory.
3. Run `node --test tests/community.test.js` with Node.js 24. When the source changes, the failure message gives the new digest. Review each translation before updating its trailing source comment. Never refresh a digest just to silence a failure.
4. Ask a fluent reader to check the prose. Automated checks compare examples and references, not language quality.

For new languages, add the locale to the test's file list and link it from every edition.
