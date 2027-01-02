---
name: boring-code
description: Takes a software change from request to verified result, choosing the engineering stages it needs and checking each one before the next. Start here for any task that ends in changed application code, such as a feature, a webhook or other integration, a schema change or rename, a clean-up, a refactoring or a bug fix, and for reviewing such a change. Do not use for one-line edits, questions, formatting, visual design, copywriting or commit messages. For a question about one stage only, use the matching boring-* skill.
---

# Boring code

Boring code does what it looks like it does, fails where the problem is, and can
be changed in one place. This skill runs the work in order. Each stage answers
one question, and the next stage starts from that answer.

## 1. Pick the path

| The task | Path |
| --- | --- |
| New behaviour | requirements → modeling → architecture → reliability → testing → construction → release |
| Small change to something that exists | requirements → testing → construction → release |
| Clean-up or refactoring | requirements → testing → construction |
| Something fails | debugging → testing → construction → release |
| A live schema, event or API changes | requirements → modeling → reliability → testing → construction → release |
| Review of a change | Check the "Done when" of each stage the change touches. Report, and edit nothing. |

Drop a stage when its question has nothing to be about. No stored data means no
modeling. No network, queue, schedule or concurrent write means no reliability.
Add a stage as soon as the work turns out to need it.

**If reliability or debugging is in the path, load `boring-reliability` or `boring-debugging`
now, before you write any code.** Their mistakes look correct when you read them, and
fixing them later changes the design.

## 2. Work through it

| Stage | Question | Done when | Load its skill when |
| --- | --- | --- | --- |
| **requirements** | What has to be true, and what is there today? | There are acceptance cases and a limit to the scope | The request is vague, or you would remove code you cannot explain |
| **modeling** | What are the facts, and what must never exist? | Key, owner, states and constraints are decided | A table, entity, type or status changes |
| **architecture** | Which module hides which decision? | The main flow shows every effect, in order | You add a module, layer, shared helper or public API |
| **reliability** | What if it happens twice, late, never, or at the same time? | Every crossing has the four answers | Always |
| **testing** | How will we know? | The new test failed for the expected reason, and the tests of current behaviour passed | You fix a bug, or the code has no tests |
| **construction** | What is the smallest slice that passes? | Tests are green and no failure is hidden | You take outside input or handle errors |
| **release** | How does it go live, and how does it come back? | The real flow ran, and the way back is known | Something already running changes shape |
| **debugging** | What is the cause? | The cause is proven by evidence | Always |

- The skill of a stage has its name with a prefix, such as `boring-testing`. Load it
  when you reach the stage and the last column applies. Otherwise the row is enough. If
  it is not installed, work from the row. At the end, give the user the command that adds
  the missing ones: `npx skills add whoisclebs/skills/plugins/boring-code --skill "*"`.
- An answer takes one to five lines, not a document. If the project keeps specs or
  decision records, put it there.
- Look in the project before you ask. Ask only when the answer changes what you
  build. Otherwise, state the assumption and go on.

## 3. Gates that do not bend

1. **The test stays.** It is in the project's test suite, and you saw it fail first.
   A script that you delete proves nothing tomorrow.
2. **Old behaviour is pinned before it is touched.** Code without tests gets one
   that passes on the current version.
3. **No failure becomes a normal-looking value.** No `catch` that logs and returns
   `null`, `0`, `false` or an empty list.
4. **A repeat does no harm, and nothing waits on the network while it holds something.**
   Every write that can be sent again is safe to run twice. No transaction, row lock or
   pooled connection stays open during a network call, such as sending an email.
5. **The old version keeps working** until nothing uses it.
6. **Only what ran is reported as checked.**

If you cannot pass a gate, say which one and why. Do not go around it.

## 4. Go back when an answer changes

- Reliability needs a key or a state that does not exist: back to modeling.
- The test is hard to write: back to architecture. Nobody knows the expected result:
  back to requirements.
- Something fails and you cannot say why: debugging, before any other edit.

Redo only what the new answer changes.

## 5. When two rules disagree

- **Hide or show?** Hide how it is done: format, protocol, storage, retry policy.
  Show what happens: the steps and their effects.
- **Duplicate or share?** Lookalike code may repeat until a third case shows the real
  pattern. A business rule, formula or wire format has one home from the start.
- **Now or later?** Decide keys, ownership and public contracts now. Leave layers and
  extension points for later.
- **This skill or the repository?** A consistent local convention wins on structure and
  style. The gates still apply.

## 6. Report

Start with what works now. Then give the decisions that the user has to make, and what
you did not check. Mention other problems you noticed without fixing them. Name the
stages you dropped in one line. Do not narrate the ones you did.
