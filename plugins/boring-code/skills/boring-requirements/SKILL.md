---
name: boring-requirements
description: Turns a request into acceptance cases, constraints and a scope, and explains why existing code is the way it is. Use when asked only to scope, specify or break down a change, to find out whether code is safe to remove, or when boring-code reaches this stage. To deliver the change itself, start with boring-code. Do not use to estimate deadlines or plan a product roadmap.
---

# Requirements

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** what has to be true when this is done, and what is there today?

**Delivers:** acceptance cases, constraints and a limit to the scope, in a few lines.
The cases become the tests.

## 1. Check the premise

A request often arrives as a solution. Find the problem behind it, and look in the code
before you accept either one.

- Does the problem exist? Run it, query it or read the path it takes.
- Does something in the project already solve it?
- What could be removed or corrected so that the problem disappears? Consider this
  before any option, cache, flag or layer.

**Incorrect:** "Add a cache to the orders page" becomes a cache.

**Correct:** "The page runs one query per order, 200 in total. One join makes it fast, and
there is no cache to invalidate. Shall I do that instead?"

## 2. Explain what is already there

Strange code is often the fix for something you have not seen: a partner's bug, a race,
a legal rule. Before you plan to change or remove it:

1. Find when it arrived: `git log -S '<the code>' -- <file>`. Read that commit and its issue.
2. Find who depends on it: callers, tests, configuration, other repositories.
3. Say the reason in one sentence, and say why it no longer holds.

If you cannot complete step 3, the code stays. Tell the user what you could not explain.
"It looks unused" is not a reason.

## 3. Write the cases

Use concrete values, and write down what the system does when things go wrong. Most
requests describe only the good day.

**Incorrect:** "The webhook should be robust and handle errors properly."

**Correct:**

- `payment.paid` for a pending order of 1999 cents: the order is paid, one receipt is sent.
- The same event again: nothing changes, and no second receipt.
- The amount differs from the order: the order stays pending, and someone is told.
- The email provider is down: the order is paid, and the receipt goes out later.

## 4. Find the constraints

Only those that change the design:

- Is it live? Who else reads or writes the same data?
- How much, how often, and how late can it be?
- What is expensive to get wrong: money, personal data, a public contract?

Take the answers from the README, schema, configuration and history. Ask the user only
what you could not find and what changes the result. Otherwise, write the assumption.

## Done when

- [ ] Each case can pass or fail without an opinion.
- [ ] At least one case covers a repeat, a refusal or a failure.
- [ ] Out of scope is written down.
- [ ] Every piece of code that will be removed has its reason explained.

Used on its own, stop here and show the cases. In a longer flow, go on to the model if data
changes, and to the tests if it does not.
