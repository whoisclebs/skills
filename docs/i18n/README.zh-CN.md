<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/skills-dark.svg">
    <img src="../assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><a href="../../README.md">English</a> · <a href="../../README.pt-BR.md">Português</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.ru.md">Русский</a> · <a href="README.ko.md">한국어</a></p>

<p align="center"><strong>为日常开发任务准备的智能体技能。</strong></p>

## 试用 draft-commit

假设你修复了重复通知的问题，同时更新了安装指南。把这两项修改暂存后，向智能体提出请求。

> 请阅读暂存区的差异，按 Conventional Commits 格式起草提交信息。如果改动互不相关，请建议如何拆分。

一种可能的回答

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

这项技能只起草文本，不修改文件、暂存区或提交历史。如果没有暂存的改动，它会说明原因并停止。也可以直接提供补丁。

[阅读技能说明](../../plugins/git-workflow/skills/draft-commit/SKILL.md) · [git-workflow](../../plugins/git-workflow/README.md)

## 安装

每个智能体只选择一种安装方式。Claude Code 和 Codex 安装整个插件。通过 Vercel Skills CLI 可以单独安装技能。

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

## 参与贡献

[提出技能建议](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) · [报告触发问题](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) · [适合新手的任务](https://github.com/whoisclebs/skills/contribute)

提交前请测试正常请求、相似但不适用的请求以及缺少输入的情况。请使用虚构数据。

[贡献指南](../../CONTRIBUTING.md) · [测试指南](../testing-skills.md) · [安全政策](../../SECURITY.md)

<!-- source: 8f213fa51bd4fd1b44cb53fefad833745bdea1676b9b69b6a70151e19c3d70b3 -->
