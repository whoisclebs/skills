<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/skills-dark.svg">
    <img src="../assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><a href="../../README.md">English</a> · <a href="../../README.pt-BR.md">Português</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <strong>Español</strong> · <a href="README.ru.md">Русский</a> · <a href="README.ko.md">한국어</a></p>

<p align="center"><strong>Skills para las tareas diarias de desarrollo.</strong></p>

## Prueba draft-commit

Imagina que has corregido las notificaciones duplicadas y actualizado la guía de instalación. Con ambos cambios en el área de preparación, pídele al agente lo siguiente.

> Lee los cambios preparados y redacta un mensaje según Conventional Commits. Si los cambios son independientes, sugiere cómo dividirlos.

Una posible respuesta

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

La skill propone texto sin modificar los archivos, el índice ni el historial. Si no hay cambios preparados, avisa y se detiene. También puedes proporcionar un parche directamente.

[Leer las instrucciones](../../plugins/git-workflow/skills/draft-commit/SKILL.md) · [git-workflow](../../plugins/git-workflow/README.md)

## Instalación

Elige un método por agente. Claude Code y Codex instalan el plugin completo. Con la CLI de Vercel puedes elegir una sola skill.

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

## Cómo contribuir

[Proponer una skill](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) · [Informar de una activación incorrecta](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) · [Tareas para empezar](https://github.com/whoisclebs/skills/contribute)

Prueba una petición válida, otra parecida que no deba activar la skill y un caso sin datos suficientes. Usa datos ficticios.

[Guía de contribución](../../CONTRIBUTING.md) · [Pruebas](../testing-skills.md) · [Seguridad](../../SECURITY.md)

<!-- source: 8f213fa51bd4fd1b44cb53fefad833745bdea1676b9b69b6a70151e19c3d70b3 -->
