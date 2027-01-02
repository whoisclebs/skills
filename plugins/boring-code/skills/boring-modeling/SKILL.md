---
name: boring-modeling
description: Models data before code, covering keys, ownership, source of truth, valid states and database constraints. Use when asked only to design or review a schema, entity, domain type or status field, or when boring-code reaches this stage. To deliver a change that needs a new model, start with boring-code. Do not use for query tuning, analytics dashboards or machine learning models.
---

# Modeling

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** what are the facts, and what must never exist?

**Delivers:** tables and types, with their keys, owners, states and constraints.

Examples are TypeScript and PostgreSQL. Carry over the shape, not the syntax.

## 1. Answer before the first function

The usual mistake is to mirror the request JSON as a table, then add a nullable column each
time a rule changes.

- **Key.** What makes two rows the same thing in the business, not only in `id`?
- **Owner.** Which single module or service writes each table?
- **Truth.** Which values are facts, and which can be computed from them?
- **History.** What must still be true of this row next year? An order keeps the price and
  address it was placed with.
- **Never.** Which combinations must not exist?

A wrong key or two owners cost a migration. A missing column costs one line, so do not add
columns for needs that nobody has stated.

## 2. Keep one source of truth

**Incorrect:** two facts that drift apart, and a flag to apologize for it.

```sql
orders(id, total_cents, is_total_synced)
order_items(order_id, price_cents, quantity)
```

**Correct:** compute the total. If reads are measurably too slow, store it as a projection that
its owner updates in the same transaction as the items.

When money or stock has to be audited, reversed or reconciled, store the movements and derive
the balance. A refund is then a new row, not an edit. A counter that nobody audits does not need
this.

```sql
CREATE TABLE ledger_entries (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id      bigint NOT NULL REFERENCES accounts,
  idempotency_key text   NOT NULL UNIQUE,
  amount_cents    bigint NOT NULL CHECK (amount_cents <> 0),
  created_at      timestamptz NOT NULL DEFAULT now()
);
```

## 3. Give each state its own shape

Four loose booleans allow sixteen states when the business has four.

**Incorrect:**

```ts
type Payment = {
  status: string; isPaid: boolean; isCancelled: boolean;
  paidAt?: Date; transactionId?: string; failureReason?: string;
};
```

**Correct:** each variant carries only what is true in it, and a transition accepts only the state
it can start from.

```ts
type Payment =
  | { status: 'pending'; expiresAt: Date }
  | { status: 'paid'; transactionId: string; paidAt: Date }
  | { status: 'failed'; reason: FailureReason; failedAt: Date };

type Paid = Extract<Payment, { status: 'paid' }>;
function refund(payment: Paid, refundId: string): Refunded { /* ... */ }
```

Match on a closed set without a `default`, so that a new variant breaks the build. Without
exhaustive matching, throw on the unexpected value. In a language without sum types, use a closed
enum, private fields and one function per transition.

## 4. Put the rule where every writer meets it

Scripts, backfills and other services write to the database too. A check in the application is also
a race: two requests can both read "not found" and insert.

**Incorrect:**

```ts
if (!(await db.findByEmail(email))) await db.insertUser({ email });
```

**Correct:** `UNIQUE (email)`, with the conflict handled as an expected outcome. Use `NOT NULL`,
`REFERENCES`, `CHECK` and exclusion constraints the same way. The table repeats what the type says:

```sql
CHECK ((status = 'paid') = (transaction_id IS NOT NULL AND paid_at IS NOT NULL)),
CHECK (status = 'paid' OR (transaction_id IS NULL AND paid_at IS NULL))
```

## 5. Wrap a primitive only when it pays

Create a type when the value has a rule (`Percentage`), when it can be swapped with its neighbour
(`fromAccount` and `toAccount`, cents and units), or when several callers repeat the same check.
Leave free text as a string. If the type is harder to read than the mistake it prevents, use an enum.

## Done when

- [ ] Each table has a business key and one writer.
- [ ] No stored value can be computed from another, unless its owner updates both together.
- [ ] You tried to write down a forbidden combination, and the type or a constraint refused it.

Used on its own, stop here and show the model. If a table that is already live changes, the change goes
out in steps: see `boring-release`.
