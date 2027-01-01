<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/skills-dark.svg">
    <img src="../assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><a href="../../README.md">English</a> · <a href="../../README.pt-BR.md">Português</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.ru.md">Русский</a> · <a href="README.ko.md">한국어</a></p>

<p align="center"><strong>日々の開発に役立つエージェントスキル。</strong></p>

## draft-commit を試す

通知の重複を修正し、インストール手順も更新したとします。両方の変更をステージしてから、エージェントに次のように依頼します。

> ステージ済みの差分を読み、Conventional Commits に従ってコミットメッセージを提案してください。無関係な変更があれば分割案も示してください。

回答例

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

このスキルは文章を提案するだけで、ファイルやインデックス、履歴は変更しません。ステージ済みの変更がなければ、その旨を伝えて終了します。パッチを直接渡すこともできます。

[スキルの指示を読む](../../plugins/git-workflow/skills/draft-commit/SKILL.md) · [git-workflow](../../plugins/git-workflow/README.md)

## インストール

エージェントごとに一つの方法を選んでください。Claude Code と Codex ではプラグイン単位で、Vercel Skills CLI ではスキル単位で導入できます。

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

## コントリビュート

[スキルを提案する](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) · [誤作動を報告する](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) · [初めての方向けの課題](https://github.com/whoisclebs/skills/contribute)

架空のデータで、対象となる依頼、よく似た対象外の依頼、入力が不足した場合の挙動を確認してください。

[貢献ガイド](../../CONTRIBUTING.md) · [テストガイド](../testing-skills.md) · [セキュリティ方針](../../SECURITY.md)

<!-- source: 8f213fa51bd4fd1b44cb53fefad833745bdea1676b9b69b6a70151e19c3d70b3 -->
