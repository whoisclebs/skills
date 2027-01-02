---
name: boring-release
description: Plans how a change reaches a running system without breaking the version already there, and how it comes back. Use when asked only to plan a migration, rollout or rollback, to check whether a schema, event or API change is safe to deploy, or when boring-code reaches this stage. To write the change as well, start with boring-code. Do not use for commit messages, changelogs, version numbers or package publishing.
---

# Release

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** how does it go live, and how does it come back?

**Delivers:** the steps in order, the way back from each one, and the result of running the real flow.

## 1. Find out what is live

Check the README, deploy configuration and history, or ask. Before the first release, or when one process owns the data and can
stop, make the change in one step and skip to section 4.

## 2. Expand, migrate, contract

During a deploy, old and new code run side by side. A rename or a drop in one step breaks whichever version is still running. So
does a rollback.

**Incorrect:** ships together with the code that uses the new name.

```sql
ALTER TABLE users RENAME COLUMN name TO full_name;
```

**Correct:** each step is its own deploy, and each can be rolled back.

1. **Expand.** Add `full_name` as nullable. Old code does not notice.
2. **Write both.** New code writes both columns and still reads `name`.
3. **Backfill** in batches once no old instance is running, then check that no row differs.
4. **Switch reads** to `full_name`. Keep writing both.
5. **Stop writing** `name`, once no reader is left.
6. **Contract.** Drop `name` in a later release.

Deliver only the steps that are safe to ship now. List the rest with the condition that allows each one. Do not leave their
migration files where the next deploy would run them.

The same order works for event fields, API fields, queue names and configuration keys. Consumers that you do not deploy need a date,
and you need a way to see who still uses the old version.

Any observable behaviour may have someone depending on it: a default sort, an error text, a `null`. Treat a change to it as a change
to a contract, even if no document mentions it.

Watch for statements that block writes on a large table. In PostgreSQL, create indexes with `CONCURRENTLY`, add a constraint as
`NOT VALID` before you validate it, and set a `lock_timeout`.

## 3. Write the way back

For each step, say what you would do if it went wrong one hour later, when there is new data. If the only answer is to restore a
backup, the step is too big. Split it, or tell the user before it ships.

## 4. Run the real flow

Passing tests do not show that the program starts. Run the application and follow the path that its user will take: the command, the
page, the request. Do it once for the good case and once for the case that used to fail.

Report the command and what you saw. If you could not run something, write that, and give the exact step for the user to do it. "It
should work" is not a result.

## Done when

- [ ] The version that is running now keeps working after each step.
- [ ] Each step has a way back.
- [ ] The real flow ran, or the report says that it did not.

Do not deploy, migrate a shared database or publish anything unless the user asked you to.
