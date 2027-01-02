---
name: boring-debugging
description: Finds the proven cause of a bug, flaky test, CI failure, timeout, crash or wrong result before anything is changed. Use when asked only why something fails, when an earlier fix did not hold, or when boring-code reaches this stage. To deliver the fix as well, start with boring-code. Do not use for building new behaviour or for reviewing code that works.
---

# Debugging

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** what is the cause?

**Delivers:** a reproduction that fails on demand, and one sentence with the cause and the evidence for it.

The common failure is to change three things until the error goes away. Edit nothing until step 5, except to observe.

## 1. Reproduce it

Get a command that fails, and run it before you form an opinion. If the failure is intermittent, do not settle for running it in a
loop. Find what has to happen in a bad order, and force that order: slow one side down, fix the seed, freeze the clock.

A reproduction of a hang can hang too. Put a limit on the whole command from the first run, as in `timeout 30 npm test`.

If you cannot reproduce it, say so. Everything after this is then a guess, and the report has to call it one.

## 2. Check the report

- Is the version that runs the one you are editing?
- Does the error come from where the message says?
- What changed since it last worked? Look at `git log`, dependencies, configuration and data.

## 3. State one hypothesis and its prediction

Write it so that it can be wrong: "If the connection pool is exhausted, `waiting` is above zero when it hangs."

## 4. Try to prove it wrong

Use the cheapest log, query or breakpoint that would contradict it. If the evidence does not fit, drop the hypothesis and go back to
step 3. Keep a list of what you ruled out.

## 5. Change one thing

Run the reproduction again. If the change did not help, revert it before you try the next idea.

## 6. Look for its relatives

Search for the same pattern and check the other callers. Fix the cause once, where they all pass. Report the relatives that are
outside the task.

## Silencing is not fixing

Each of these needs the cause written down first, and the user's agreement if it ships as a stopgap:

- raising a timeout or a memory limit
- adding a retry, a `sleep` or a `catch`
- skipping, loosening or deleting a test
- clearing a cache or restarting, with no idea why it helps

**Incorrect:** "CI was cancelled at 40 minutes, so I raised the limit to 60."

**Correct:** "The test step went from 8 to 30 minutes when a change made each case rebuild the cache. I restored the shared cache, and it
is back to 8. The limit stays at 40."

## Done when

- [ ] The reproduction fails on demand without the fix, and you saw it.
- [ ] The cause explains every symptom, including why it did not always happen.
- [ ] You can say what evidence would have proved you wrong.

Used on its own to investigate, stop here and report. To fix it, keep the reproduction as a test in the project's suite, then make the
smallest change that turns it green.
