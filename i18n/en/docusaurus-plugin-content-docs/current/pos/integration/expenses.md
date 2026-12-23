---
title: Expenses
description: Copy the shop's expenses to accounting, or send bills and their payments to Sepetak so profit and loss is complete.
sidebar_position: 15
---

# Expenses

Reading needs the right **Keuangan** (Finance), changing needs **Pengeluaran** (Expenses).

## Copying

`GET /shops/{shop}/expenses` uses a [cursor that works the same way as for orders](/pos/integration/sales). A deleted expense arrives again with `deleted_at` filled in, and no longer counts. `GET /shops/{shop}/expenses/{id}` reads one expense.

| Field    | Value            | Meaning                                                                           |
| -------- | ---------------- | --------------------------------------------------------------------------------- |
| `kind`   | `expense`        | A cost, lowers profit                                                             |
|          | `stock_purchase` | Buying goods. Does not lower profit, because goods are counted when they are sold |
| `source` | `manual`         | Typed in the backoffice, or sent through the API                                  |
|          | `receipt`        | Incoming goods that have a bill                                                   |
|          | `drawer`         | Money from the cash drawer                                                        |
|          | `payroll`        | Pay that was paid out, one amount without names                                   |

`amount` is the bill, `paid_amount` what has been paid, and `remaining` what is still owed.

`supplier_id` points to [the supplier](/pos/integration/purchases), and stays the same when the name is changed. It is `null` when the supplier is not on record.

A bill from a purchase order has `source` `receipt`, and its `ref_id` is the ID of the purchase order. While nothing of it is paid, its `amount` can change, or the bill is deleted (`deleted_at`), when the business corrects what arrived.

## Sending

This program records an unpaid bill, then its payment. Run it twice and there is still one of each.

```python title="bills.py"
import sys
from sync import API, session, shops  # the file from /pos/integration/sales; copies first

def send(path, number, body):
    r = session.post(f'{API}/shops/{shops[0]}/expenses{path}', json=body, timeout=30, headers={'Idempotency-Key': number})
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

bill = send('', 'INV-0912', {                                 # your document number
    'kind': 'expense', 'category': 'Listrik & air', 'supplier': 'PLN', 'note': 'December bill',
    'amount': 750000, 'paid_amount': 0, 'spent_on': '2026-12-14', 'due_on': '2026-12-28'})
print('Recorded', bill['id'])

bill = send(f"/{bill['id']}/payments", 'INV-0912-payment', {'amount': 750000, 'paid_on': '2026-12-20'})
print('Remaining', bill['remaining'])
```

- **No money moves.** This call only makes a record. There is no field for the payment method; write it in `note` if you need it.
- When sent again, `POST /shops/{shop}/expenses` gives its first answer, not what is owed now. For that, read `GET /shops/{shop}/expenses/{id}`.
- Without `paid_amount`, the expense counts as fully paid on `spent_on`.
- Money taken from the drawer is recorded by staff in Kasir (the till app), and becomes an expense by itself. If you send it here as well, it counts twice.
- Write `category` exactly as it is in the shop. The report adds up identical words.
- Without `outlet_id`, the expense belongs to the whole shop.

## Correcting

| Call                                                    | What it does                                                             |
| ------------------------------------------------------- | ------------------------------------------------------------------------ |
| `POST /shops/{shop}/expenses`                           | Records an expense                                                       |
| `PATCH /shops/{shop}/expenses/{id}`                     | Changes the fields you send. `amount` cannot go below what has been paid |
| `POST /shops/{shop}/expenses/{id}/payments`             | Records a payment, at most the `remaining` amount                        |
| `DELETE /shops/{shop}/expenses/{id}/payments/{payment}` | Undoes a payment record. It becomes owed again                           |
| `DELETE /shops/{shop}/expenses/{id}`                    | Deletes it. It can still be read, and no longer counts                   |
| `POST /shops/{shop}/expenses/{id}/restore`              | Brings back a deleted one, with its payments                             |

Only `source` `manual` can be changed or deleted. Payments can also be recorded for `receipt`. The others answer `409 expense_locked` or `409 expense_payroll`, and are handled in the backoffice.
