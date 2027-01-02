---
name: boring-architecture
description: Decides module boundaries, interfaces, public contracts and where effects happen. Use when asked only how to structure code, whether to extract duplication or add a layer, or why a structure feels over-engineered, or when boring-code reaches this stage. To deliver the change itself, start with boring-code. Do not use for cloud infrastructure, folder renames or visual layout.
---

# Architecture

To deliver a whole change, load `boring-code` first. It decides what comes before and after this stage.

**Question:** which module hides which decision?

**Delivers:** the modules, their signatures, and the main flow with its effects in order.

Examples are TypeScript. A consistent convention in the repository wins over any rule here.

## 1. Write the main flow first

Write the steps as the code will read, with every effect visible.

**Incorrect:** nothing here says that a customer gets an email.

```ts
await orders.save(order); // an ORM hook sends the email and updates the stock
```

**Correct:**

```ts
await db.transaction(async (tx) => {
  await reserveStock(tx, order);
  await orders.save(tx, order);
  await outbox.add(tx, orderConfirmationEmail(order));
});
```

Keep a linear function in one piece while it reads from top to bottom. Seven private methods that are
each called once make the reader rebuild the order.

## 2. Give each module a decision to hide

Split by what is likely to change (a format, a protocol, a pricing rule), not by the order of execution.
Prefer a small interface over a large amount of work. Absorb the hard case inside instead of giving
every caller an option to set.

Test a layer by deleting it in your head and pasting its body into the caller. If the caller gets no
harder to understand, the layer was hiding nothing.

**Incorrect:** every new field is an edit in four files.

```ts
class OrderController { get(id) { return this.service.getOrder(id); } }
class OrderServiceImpl implements OrderService { getOrder(id) { return this.manager.getOrder(id); } }
class OrderManager { getOrder(id) { return this.repository.findById(id); } }
```

**Correct:** the handler calls the module that owns the query.

```ts
app.get('/orders/:id', async (req, res) => {
  res.json(toResponse(await orders.find(parseOrderId(req.params.id))));
});
```

An interface with one implementation needs a reason today: a clock, a network or a payment gateway that
tests have to replace. "A second provider one day" is not one. It costs something now, and it usually has
the wrong shape when that day comes.

## 3. Share the reason, not the text

**Incorrect:** two rules that looked alike in March.

```ts
function calculateAmount(base: Cents, rate: Rate, isPartner: boolean, skipTax: boolean): Cents
```

**Correct:** `orderFee()` and `partnerCommission()`, even if their bodies are almost the same today. Tax law
changes one, and a sales contract changes the other.

- Extract when a third case appears **and** all three change for the same reason.
- If a shared function already has flags for its callers, do not add another. Inline it into each caller,
  delete the branches that caller never takes, then see whether anything is still common.
- One piece of knowledge has one home from the second use: a tax formula, a permission rule, a token format
  that must match everywhere.

## 4. Weaken what ties modules together

Two places are coupled when changing one forces a change in the other. Move to a form that the compiler can
check. It matters more the further apart they are and the more callers there are. Inside one function it
rarely does.

| They have to agree on | Example | Replace with |
| --- | --- | --- |
| Position | `create(id, true, false)` | Named fields |
| Meaning | `status === 3` | An enum or a union |
| Order of calls | `init()` before `send()` | A factory that returns it ready |
| Algorithm | Both sides build the same signature | One shared implementation |
| Value | `total` has to equal the sum of the items | A computed value |
| Timing | `sleep(500)` and then read | A signal, or a wait on a condition |
| Instance | Both import the same hidden singleton | A dependency passed in |

## 5. Keep the public surface small

With enough users, someone depends on every observable behaviour: field order, error text, `null` against a
missing field, the default sort.

- Export the minimum. Adding later is easy. Removing is a breaking change.
- Map storage rows to the public response by name. Returning the row publishes every column you add later.
- Give errors a stable code, or clients will match on the text.

## Done when

- [ ] The main flow fits on one screen and shows every effect, in order.
- [ ] Each module has one sentence that says which decision it hides.
- [ ] No layer, option or interface is there only for a future case.

Used on its own, stop here and show the flow and the signatures. In a longer flow, go on to reliability if
anything leaves the process, and to the tests if nothing does.
