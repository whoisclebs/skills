<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/skills-dark.svg">
    <img src="../assets/skills-light.svg" width="475" alt="whoisclebs / skills">
  </picture>
</p>

<p align="center"><a href="../../README.md">English</a> · <a href="../../README.pt-BR.md">Português</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.ru.md">Русский</a> · <strong>한국어</strong></p>

<p align="center"><strong>일상적인 개발 작업을 위한 에이전트 스킬.</strong></p>

## draft-commit 사용해 보기

중복 알림 문제를 수정하고 설치 안내서도 업데이트했다고 가정해 보세요. 두 변경 사항을 스테이징한 후 에이전트에 다음과 같이 요청하세요.

> 스테이징된 변경 사항을 읽고 Conventional Commits 형식으로 커밋 메시지를 작성해 줘. 서로 관련 없는 변경 사항은 어떻게 나누면 좋을지 알려 줘.

응답 예시

```text
fix(retry): send one notification per failed job
docs: update the installation steps
```

이 스킬은 메시지만 제안하며 파일, 인덱스, 커밋 기록을 변경하지 않습니다. 스테이징된 변경 사항이 없으면 그 사실을 알리고 중단합니다. 패치를 직접 제공해도 됩니다.

[스킬 지침 보기](../../plugins/git-workflow/skills/draft-commit/SKILL.md) · [git-workflow](../../plugins/git-workflow/README.md)

## 설치

에이전트마다 한 가지 방법만 선택하세요. Claude Code와 Codex는 플러그인 전체를 설치합니다. Vercel Skills CLI에서는 개별 스킬을 선택할 수 있습니다.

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

## 기여하기

[스킬 제안](https://github.com/whoisclebs/skills/issues/new?template=skill.yml) · [잘못된 실행 보고](https://github.com/whoisclebs/skills/issues/new?template=behavior.yml) · [처음 기여하기 좋은 이슈](https://github.com/whoisclebs/skills/contribute)

가상 데이터를 사용해 정상 요청, 비슷하지만 스킬을 실행하면 안 되는 요청, 입력이 부족한 상황을 테스트하세요.

[기여 가이드](../../CONTRIBUTING.md) · [테스트 가이드](../testing-skills.md) · [보안 정책](../../SECURITY.md)

<!-- source: 8f213fa51bd4fd1b44cb53fefad833745bdea1676b9b69b6a70151e19c3d70b3 -->
