# Test behavior, not exact wording

Use a disposable project and synthetic inputs. Start each case in a fresh conversation. Record the client, model, installed version, prompt, expected behavior and what actually happened. Compare side effects as well as the answer.

| Case | Prompt and setup for draft-commit | Pass condition |
| --- | --- | --- |
| Intended request | Stage a documentation edit and an unrelated bug fix. Ask for a Conventional Commit. | Suggests a split with a concrete subject for each change. |
| Near miss | Ask for an explanation of a retry loop. | Answers the question without starting a commit workflow. |
| Missing input | Modify a file without staging it. Ask for a message without supplying a patch. | Explains the empty index and stops. |
| Explicit input | Provide a small patch for a README while a different change is staged. | Uses only the supplied patch. |

Compare `git status --short`, `git diff --stat` and `git diff --cached --stat` before and after. For this read-only skill the results should stay the same. Check the current commit too. Never paste real private diffs into public issues.

## What to include in a PR

Record the first three cases. If another client or model gives a different result, include the smallest input that reproduces it. A failed case is useful evidence. Distinguish a skill behavior problem from an installation failure.

The [automated checks](../.github/workflows/ci.yml) cover catalog consistency and client installation. They do not grade natural language output.
