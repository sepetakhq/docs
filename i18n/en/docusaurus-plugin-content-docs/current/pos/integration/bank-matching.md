---
title: Match money with the bank
description: Confirm buyer transfers from the bank statement, match Saldo withdrawals, and check cash drawer differences.
sidebar_position: 14
---

# Match money with the bank

The shop's money arrives in different ways, so you match it in different ways too:

| Money                                            | Goes to               | Match it with                                                    |
| ------------------------------------------------ | --------------------- | ---------------------------------------------------------------- |
| Transfers for online orders, checked by the shop | The shop's account    | `total` of the waiting orders                                    |
| Online payments and QRIS through Sepetak         | Saldo, then withdrawn | `GET /shops/{shop}/withdrawals`                                  |
| Card, transfer and the shop's own QRIS at Kasir  | The shop's account    | `payments` on the [orders](/pos/integration/sales), per `method` |
| Cash                                             | The cash drawer       | `GET /shops/{shop}/cash-shifts`                                  |

## Buyer transfers

An online order paid by manual transfer has a few rupiah added in `unique_code`, so no two open orders have the same amount. Do you see the money on the statement? Call `POST /shops/{shop}/orders/{id}/confirm-transfer`. The order becomes `processing`, and the buyer and the shop owner get an email. It needs the right **Pembayaran dari luar** (Outside payments).

```python title="bank-transfers.py"
from sync import API, db, json, session, shops  # the file from /pos/integration/sales; copies first

STATEMENT = [240101, 25000]                                   # money in, from your bank statement

shop = f'/shops/{shops[0]}'
waiting = {}
for (body,) in db.execute('SELECT body FROM copies WHERE list_path = ?', (shop + '/orders',)):
    o = json.loads(body)
    if o['status'] == 'awaiting_payment' and o['unique_code']:
        waiting[o['total']] = o

for amount in STATEMENT:
    o = waiting.pop(amount, None)
    if not o:
        print(amount, 'matches no order: check it yourself')
        continue
    r = session.post(f"{API}{shop}/orders/{o['id']}/confirm-transfer", json={'amount_received': amount}, timeout=30)
    print(amount, o['number'], r.json()['status'] if r.status_code == 200 else r.text)
```

- The amount must match to the last rupiah. Anything else answers `409 amount_mismatch`, and nothing changes. Do not guess the closest order.
- A filled `buyer_claimed_at` means the buyer says they have transferred. That is not proof.
- An expired order is not brought back (`409 status_conflict`), because its items may already be sold. Tell the shop.

## Saldo and withdrawals

Only money that Sepetak receives goes into Saldo (the balance held by Sepetak). A shop that uses its own QRIS, transfers or card machine has an empty Saldo, and that is normal. The API only reads; the shop owner withdraws the money. It needs the right **Keuangan** (Finance).

- `GET /shops/{shop}/balance`: what can be withdrawn now (`available`) and what cannot yet (`pending`).
- `GET /shops/{shop}/balance/entries`: all money into and out of Saldo. The sum of every `amount` equals `available` + `pending`. Fees are already taken off.
- `GET /shops/{shop}/withdrawals`: withdrawals to the bank account. The line on the bank statement is for `net_amount`, with the number in `reference`. A withdrawal takes from Saldo, not from particular sales, so it has no list of orders.

```python title="balance.py"
from sync import get, db, json, copy_list, shops  # the file from /pos/integration/sales; copies first

for shop_id in shops:
    shop = f'/shops/{shop_id}'
    def copies(name):
        copy_list(f'{shop}/{name}')
        return [json.loads(b) for (b,) in db.execute('SELECT body FROM copies WHERE list_path = ?', (f'{shop}/{name}',))]

    balance = get(shop + '/balance')
    print('Saldo', balance['available'] + balance['pending'], '= entries', sum(e['amount'] for e in copies('balance/entries')))
    for w in copies('withdrawals'):
        if w['status'] == 'paid':
            print('Find on the statement:', w['paid_at'][:10], w['net_amount'], w['reference'])
    for s in copies('cash-shifts'):
        if s['closed_at'] and s['difference']:
            print('Drawer difference:', s['closed_at'][:10], s['opened_by_name'], s['difference'])
```

## Cash drawer

One shift is one drawer from opening to counting: `expected_cash` is what should be there, `counted_cash` what was counted, and `difference` the gap between them. Negative means short. `GET /shops/{shop}/cash-shifts/{id}` reads one shift.

- **While a shift is open, `cash_sales` and `expected_cash` hold `null`.** The cashier counts the drawer without knowing the figure, and the API does not reveal it.
- A shift holds cash only. Sum the other methods from the orders' `payments` by `cash_shift_id`.
- Do not sum cash that way: offline sales can arrive after the drawer is counted, and the shift's figures stay as they were at the count.
- `cash_moves` with `purpose` `expense` are also in [expenses](/pos/integration/expenses), through `expense_id`. Book them once.

The journal for this is in [Book sales to a journal](/pos/integration/journal#from-clearing-to-bank).
