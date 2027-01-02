---
name: boring-construction
description: Writes application code in small verified steps, with outside input parsed at the edge and no hidden failures. Use when the design and the tests already exist, when asked to check a diff for swallowed errors, silent defaults or skipped parsing, or when boring-code reaches this stage. For a change that still has to be planned or proven, start with boring-code. Do not use for styling, markup or configuration-only edits.
compatibility: The optional scan needs Git and Node.js 18 or later.
---

# Construction

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** what is the smallest slice that passes?

**Delivers:** code that turns the tests green, with nothing extra and no failure hidden.

Examples are TypeScript. Carry over the shape, not the syntax.

## 1. Work in slices

Build the shortest path that works from end to end, then widen it one case at a time. Run the tests after each step.

Do not mix moving with changing. If the code has to be tidied first, do that with no change in behaviour and the same
tests green. Then make the change, which is now small. Use separate commits if you were asked to commit. Otherwise,
name the two parts in your report. Leave out any tidying that the task does not need.

## 2. Parse once, at the edge

A check that returns `true` throws its proof away, so every layer checks again. Parsing returns a type that could not
exist if the check had failed.

**Incorrect:**

```ts
if (!isValidEmail(body.email)) throw new BadRequest();
await register(body.email); // still a string: register() has to check again
```

**Correct:**

```ts
type Email = string & { readonly __brand: 'Email' };

function parseEmail(raw: unknown): Email | ParseError { /* trim, lowercase, check */ }

async function register(email: Email) { /* no check needed here */ }
```

- The edges are HTTP handlers, queue consumers, CLI arguments, environment variables, third-party responses and files. A
  cast such as `as Order` on any of them is a skipped parse.
- Use the schema library that the project already has.
- Read all configuration once at startup, and refuse to start if it is wrong.
- Parse, load, decide, then write. A rule that fails after the first write leaves half of the work done.

## 3. Never turn a failure into a value

Code written to "not crash" moves the failure away from its cause. The job ends green and the numbers are wrong.

**Incorrect:**

```ts
function commission(order: Order): number {
  try {
    const rate = rates[order.tier] ?? 0.05; // an unknown tier is paid 5%
    return order.total * rate;
  } catch (err) {
    logger.error('commission failed', err);
    return 0; // a broken order is paid nothing
  }
}
```

**Correct:**

```ts
function commission(order: PricedOrder, rates: ReadonlyMap<Tier, BasisPoints>): Cents {
  const rate = rates.get(order.tier);
  if (rate === undefined) throw new Error(`No commission rate for tier ${order.tier}`);
  return applyRate(order.total, rate);
}
```

`?? fallback`, `|| []`, `.catch(() => null)` and `default: return false` do the same damage. Keep a fallback only if the
product asked for one. Then return it as a visibly degraded result and count how often it happens.

## 4. Decide which kind of error it is

| Kind | Examples | Answer |
| --- | --- | --- |
| **Expected** | Invalid input, insufficient funds, conflict | Return a typed result. The edge maps it to a 4xx or a message. No alert. |
| **Transient** | Timeout, 429, 503, lost connection | Retry within a limit if the call is safe to repeat. Then fail as unavailable. |
| **Bug** | Broken invariant, unmapped enum, missing config | Throw. Abort the transaction. Only the outermost handler catches it: 500 and an alert. |

Catch a specific error where you can do something about it. Otherwise let it pass. When you wrap an error, keep the original
as its cause.

State with an assertion what types cannot express: the shares add up to 100%, the start is before the end. A failed
precondition is the caller's bug, so do not repair the argument in silence. Use assertions that run in production. Those of
Java and Python can be switched off.

## Done when

- [ ] The tests are green, and so are the project's type check and lint.
- [ ] Every line of the diff serves the task.
- [ ] The scan has run. It reads the Git diff, changes nothing and sends nothing. The path is relative to this skill's folder.
      Run it from the project, with `--base <ref>` to cover a whole branch:

  ```sh
  node <skill folder>/scripts/scan.mjs
  ```

  Each finding is a lead. Fix it, or say in one line why it stands. Without Node.js, read the diff for the same things:
  swallowed errors, calls with no timeout, idempotency keys created per attempt, one-step migrations and bare boolean arguments.

Used on its own, report what changed and what you ran. In a longer flow, go on to release.
