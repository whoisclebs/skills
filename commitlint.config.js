export default {
  // Check merge commits, reverts and version tags just like any other subject.
  defaultIgnores: false,
  parserPreset: {
    parserOpts: {
      headerPattern: /^([a-z]+)(?:\(([a-z0-9][a-z0-9._/-]*)\))?!?: (\S.*)$/,
      headerCorrespondence: ['type', 'scope', 'subject'],
    },
  },
  rules: {
    'type-enum': [2, 'always', [
      'build', 'chore', 'ci', 'docs', 'feat', 'fix', 'perf', 'refactor', 'revert', 'style', 'test',
    ]],
    'type-empty': [2, 'never'],
    'subject-empty': [2, 'never'],
    'header-full-stop': [2, 'never', '.'],
    'header-max-length': [2, 'always', 100],
    'header-trim': [2, 'always'],
  },
};
