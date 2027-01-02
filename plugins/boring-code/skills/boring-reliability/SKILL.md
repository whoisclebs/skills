---
name: boring-reliability
description: Checks how code survives repeats, delays, partial failure and races when it crosses a network, queue, scheduler or transaction. Use when the question is only whether something is safe to retry, idempotent, bounded or free of races, or when boring-code reaches this stage. To build or change a webhook, job or integration, start with boring-code. Do not use for pure in-memory code or for sizing servers.
---

# Reliability

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** what if it happens twice, late, never, or at the same time?

**Delivers:** for each crossing, one line for each of the four answers.

A crossing is any point where the code calls, or is called by, something that can fail on its own: an API, a
queue, a webhook, a scheduler, an email provider, another instance. Examples are TypeScript and PostgreSQL.

## 1. List the crossings and answer

Do this before you write the code. The answers often need a key or a state that the model does not have yet.

```text
provider → webhook   twice: event ID is unique     late: update only if pending
                     never: provider retries        together: the constraint decides
webhook → email      twice: outbox row sent once    late: fine, up to one hour
                     never: alert after 5 attempts  together: the worker locks the row
```

## 2. Twice: make the write safe to repeat

Clients, queues, webhooks and schedulers all retry. Record the operation's key in the same transaction as its
effect, and let a unique constraint decide.

**Incorrect:** two deliveries can both pass the check.

```ts
if (await db.wasProcessed(event.id)) return;
await db.credit(event.accountId, event.amount);
await db.markProcessed(event.id);
```

**Correct:**

```ts
await db.transaction(async (tx) => {
  const first = await tx.query(
    'INSERT INTO processed_events (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id',
    [event.id],
  );
  if (first.rowCount === 0) return; // a repeat: nothing left to do
  await tx.credit(event.accountId, event.amount);
});
```

When you call someone else's API, the key names the business operation. Create it before the first attempt,
store it, and reuse it on every retry.

**Incorrect:** `retry(() => gateway.charge(order, { idempotencyKey: randomUUID() }))` is a new payment each time.

**Correct:** `` idempotencyKey: `order-${order.id}-charge` ``, or the stored ID of this payment attempt if the
same order can be charged again on purpose.

## 3. Late: a timeout means "unknown"

The other side may have done the work. Do not mark the payment as failed, and do not refund. Keep it pending,
then ask for its status or repeat it with the same key.

Messages also arrive out of order. Make an old one harmless with a condition in the write, such as
`WHERE id = $1 AND version < $2`.

## 4. Never: two systems cannot commit together

**Incorrect:** a crash between the two lines loses the event. In the other order, it announces an order that does
not exist.

```ts
await db.saveOrder(order);
await queue.publish('order.created', order);
```

**Correct:** save the order and an outbox row in one transaction. A worker sends the row and marks it as sent.
It can send twice, so the receiver still has to tolerate a repeat.

**Never hold a transaction, a row lock or a pooled connection across a network call.** A slow email provider
would stop every other query. A rollback cannot undo an email either.

After the last attempt, move the message aside where someone will see it.

## 5. At the same time: let the database settle it

**Incorrect:** reading, deciding in memory and writing back loses updates.

```ts
const item = await db.find(id);
if (item.stock >= qty) await db.setStock(id, item.stock - qty);
```

**Correct:** put the condition in the write, and check the row count. Zero rows is an answer that the code has to
handle.

```sql
UPDATE items SET stock = stock - $2 WHERE id = $1 AND stock >= $2;
```

## 6. Put a limit on everything

| Resource | Limit to set |
| --- | --- |
| External call | An explicit timeout. Many clients wait forever by default. |
| Retry | Transient errors only, on repeatable calls, with backoff, jitter and a maximum. |
| Whole operation | One deadline shared by all attempts, shorter than the caller's own. |
| Parallel work | A concurrency cap. `Promise.all` over a list from users has none. |
| Query and batch | A page size, or chunks for a backfill. |
| Queue and cache | A maximum size, and a decision on what happens when it is full. |

Retry in one layer. Three layers with three attempts each send 27 requests to a service that is already
struggling.

## Done when

- [ ] Every crossing has its four answers, and each answer is in the code or in a constraint.
- [ ] No network call happens inside a transaction or while a lock is held.
- [ ] Every external call has a timeout, and every retry has a maximum.

Keep it in proportion. A read-only call, or a write that is naturally repeatable, needs only the timeout. Do not
add a queue when one transaction already covers the work.

Used on its own, apply the answers and test the repeat: deliver the same thing twice, and check for one effect.
