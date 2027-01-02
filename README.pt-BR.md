<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/skills-dark.svg">
    <img src="docs/assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><a href="README.md">English</a> · <strong>Português</strong> · <a href="docs/i18n/README.zh-CN.md">简体中文</a> · <a href="docs/i18n/README.ja.md">日本語</a> · <a href="docs/i18n/README.es.md">Español</a> · <a href="docs/i18n/README.ru.md">Русский</a> · <a href="docs/i18n/README.ko.md">한국어</a></p>

<p align="center">
  <strong>Skills para as tarefas diárias de desenvolvimento.</strong><br>
  Claude Code · Codex · Vercel Skills CLI
</p>

<p align="center">
  <a href="https://github.com/whoisclebs/skills/actions/workflows/ci.yml"><img src="https://github.com/whoisclebs/skills/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/whoisclebs/skills/releases/latest"><img src="https://img.shields.io/github/v/release/whoisclebs/skills" alt="Release"></a>
</p>

<p align="center">
  <a href="https://skills.whoisclebs.com/">Catálogo</a> · <a href="#instalação">Instalação</a> · <a href="#como-contribuir">Como contribuir</a>
</p>

## Skills

| Skill | Use quando quiser |
| --- | --- |
| [boring-code](https://skills.whoisclebs.com/boring-code/) | Fazer o agente planejar e testar antes de escrever código. Você também pode chamar [cada etapa](plugins/boring-code/README.md#commands) sozinha. |
| [draft-commit](https://skills.whoisclebs.com/draft-commit/) | Receber a mensagem de commit do que está em stage. |

Você instala só a `boring-code`. Os comandos dela vêm junto: `npx skills add whoisclebs/skills/plugins/boring-code --skill "*"`.

## Experimente a draft-commit

Você corrigiu uma falha no envio de notificações e também atualizou o README. Com as duas alterações em stage, peça ao agente:

> Leia o diff em stage. Sugira uma mensagem no padrão Conventional Commits e separe mudanças independentes.

Uma resposta possível:

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

A [draft-commit](https://skills.whoisclebs.com/draft-commit/) orienta o agente a propor a divisão sem modificar arquivos, stage ou histórico. Sem mudanças em stage, ele deve avisar e parar. Você também pode fornecer um patch diretamente.

[Leia as instruções](plugins/git-workflow/skills/draft-commit/SKILL.md) · [Veja o plugin git-workflow](plugins/git-workflow/README.md)

## Instalação

Escolha uma opção por agente. Claude Code e Codex instalam o plugin completo. A CLI da Vercel permite escolher uma skill.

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

Para fixar a versão inicial, use `whoisclebs/skills@v0.1.0` como origem na Skills CLI.

## Como contribuir

- [Proponha uma skill](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) com um pedido realista e o resultado desejado.
- [Relate um comportamento inesperado](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) usando dados fictícios.
- [Escolha uma primeira tarefa](https://github.com/whoisclebs/skills/contribute) ou revise as [páginas em português e inglês](site/texts.json).

Leia o [guia de contribuição](CONTRIBUTING.md) e o [roteiro de testes](docs/testing-skills.md). Para relatos privados, consulte a [política de segurança](SECURITY.md).

<!-- source: 8f213fa51bd4fd1b44cb53fefad833745bdea1676b9b69b6a70151e19c3d70b3 -->
