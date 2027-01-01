<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/skills-dark.svg">
    <img src="../assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><a href="../../README.md">English</a> · <a href="../../README.pt-BR.md">Português</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <strong>Русский</strong> · <a href="README.ko.md">한국어</a></p>

<p align="center"><strong>Навыки ИИ-агентов для повседневной разработки.</strong></p>

## Попробуйте draft-commit

Допустим, вы устранили повторную отправку уведомлений и обновили инструкцию по установке. Добавьте оба изменения в индекс Git и попросите агента о следующем.

> Изучи изменения в индексе и предложи сообщение в формате Conventional Commits. Если изменения не связаны между собой, предложи разделить их на отдельные коммиты.

Возможный ответ

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

Навык предлагает текст, оставляя файлы, индекс и историю без изменений. Если индекс пуст, агент сообщает об этом и останавливается. Можно также передать патч напрямую.

[Инструкции навыка](../../plugins/git-workflow/skills/draft-commit/SKILL.md) · [git-workflow](../../plugins/git-workflow/README.md)

## Установка

Выберите один способ для каждого агента. Claude Code и Codex устанавливают весь плагин. В Vercel Skills CLI можно выбрать отдельный навык.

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

## Участие в проекте

[Предложить навык](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) · [Сообщить о неверном срабатывании](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) · [Задачи для новичков](https://github.com/whoisclebs/skills/contribute)

Проверьте подходящий запрос, похожий запрос вне области навыка и случай с недостаточными данными. Используйте вымышленные данные.

[Руководство для участников](../../CONTRIBUTING.md) · [Тестирование](../testing-skills.md) · [Безопасность](../../SECURITY.md)

<!-- source: 8f213fa51bd4fd1b44cb53fefad833745bdea1676b9b69b6a70151e19c3d70b3 -->
