---
name: boring-testing
description: Writes tests that fail when behaviour breaks, and judges whether a suite would catch real errors. Use when asked only to add or review tests, to cover legacy code, to turn a known bug into a regression test, or when boring-code reaches this stage. To deliver a change together with its tests, start with boring-code. Do not use to diagnose a failure whose cause is unknown, or for load testing.
---

# Testing

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** how will we know?

**Delivers:** tests in the project's own suite. New ones have been seen failing. Those that pin current behaviour
have been seen passing.

Write them before the change. If the project has no test setup, use the one that comes with the language, or the
smallest one the ecosystem expects.

A script that you run once and delete is useful for exploring. It is not a test, because nobody can run it
tomorrow.

## 1. Pin what exists

When you are about to edit code without tests, find the nearest place where you can call it and observe the result.
Assert what it does today, oddities included, and run it on the old code.

If a result looks like a bug, pin it and report it. Someone may depend on it.

## 2. Turn each case into a test

Take the acceptance cases, or the reproduction of the bug. Run each new test against the code as it is, and read the
message: it has to fail for the reason you expect, not because of a typo or a missing import.

For a race or a flaky failure, force the bad order. A test that only fails sometimes is not a regression test.

**Incorrect:** run it 50 times and hope.

**Correct:** make the slow side slow on purpose.

```ts
const store = { save: () => wait(50) }; // the job finishes first, every time
assert.equal(await runAndWait(new Jobs(store), { ms: 0 }), 1);
```

If you add a test for code that already works, break the code once and watch the test go red.

## 3. Test what the caller sees

**Incorrect:** repeats the implementation, and passes when the total is wrong.

```ts
await service.checkout(cart);
expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ id: cart.id }));
```

**Correct:** goes in through the public entry and checks the outcome.

```ts
const order = await checkout(cart, { db, gateway: fakeGateway });
expect(await db.orders.find(order.id)).toMatchObject({ status: 'paid', totalCents: 4200 });
```

Use your own real modules, and the real database when it is fast enough. Replace only what you do not control: the
partner's API, the clock, randomness. Never use real credentials in a test.

## 4. Look for what must always hold

Examples cover the cases you thought of. When the code parses, calculates, merges or changes state, add one check
over many generated inputs:

- **Round trip:** decoding what you encoded gives back the same value.
- **Repeat:** doing it twice leaves the same state as doing it once.
- **Conservation:** nothing appears or disappears. The split adds up to the total.
- **Agreement:** the fast version matches a slow and obvious one, the previous version or another backend.

Use a fixed seed so that a failure can be repeated, and keep the smallest failing input as a regression test. Check
the edges by hand as well: empty, one, the maximum, duplicates.

## Done when

- [ ] The tests are files in the project, and its usual test command runs them.
- [ ] Each new test was red for the expected reason. You can quote the message.
- [ ] The tests of current behaviour were green on the old code.
- [ ] Nothing internal is mocked only to check that it was called.

Coverage is not a goal. A getter needs no test. A rule about money does.

Used on its own, stop here and report what each test would catch. In a longer flow, go on to construction and make
them pass.
