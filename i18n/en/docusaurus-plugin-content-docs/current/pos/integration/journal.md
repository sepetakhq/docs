---
title: Book sales to a journal
description: From Integration API orders to a balanced journal, including tax, payment fees, deposits and cancellations, with a program and a one-week example.
sidebar_position: 13
---

# Book sales to a journal

For ERP and accounting. This page continues from [Copy sales](/pos/integration/sales): the orders are copied, now you book them.

One sale makes at most two documents: the sale, then its cancellation. An order with a deposit has one more, when the deposit is received. The sources:

| Journal part                   | From                                                            | Debit or credit                                |
| ------------------------------ | --------------------------------------------------------------- | ---------------------------------------------- |
| Cash, QRIS, bank, card         | `payments[].amount` + `cash_rounding` − `fee`, per `method`     | Debit                                          |
| Payment fees                   | `payments[].fee`                                                | Debit                                          |
| Ojol (delivery app) commission | `ojol.fee`                                                      | Debit, subtract from the ojol clearing account |
| Cash rounding                  | `payments[].cash_rounding`                                      | Credit; negative means debit                   |
| Tax payable                    | `tax_amount`                                                    | Credit                                         |
| Service income                 | `service_charge`                                                | Credit                                         |
| Courier payable                | `courier_cost`                                                  | Credit                                         |
| Sales                          | `sale_total` − `tax_amount` − `service_charge` − `courier_cost` | Credit                                         |
| Fee paid by the buyer          | `buyer_fee`                                                     | Subtract from its clearing account             |
| Unique transfer code           | `unique_code`                                                   | Credit, other income                           |

## Map the accounts first

`GET /shops/{shop}` lists the payment methods and apps the shop uses. Create one clearing account for each `payment_methods[].code`. Orders from an app use `method` `OJOL`. Want one account per app? Split by `ojol.app`, and map from `apps[].id`.

Old orders can use a method that has since been turned off. Keep one account for anything not mapped yet, and check what is in it.

## Common mistakes

- **`tax_amount` goes to the tax account**, not `tax_added`. `tax_added` is only the part added on top of the price. For PPN (VAT) already included in the price, `tax_added` is 0 while the tax is still there.
- **Payments add up to `total`, not `sale_total`.** `total` = `sale_total` + `buyer_fee` + `unique_code`.
- **Reverse a cancellation from your own journal**, on the date of `cancelled_at`. After the cancellation, `sale_total` becomes 0.
- **Created and cancelled before you copied it?** You do not need to book it, the same as in Laporan (Reports). Need both documents? `total`, `tax_amount` and `payments` keep their values after the cancellation.
- **Payment fees are reversed too** when a sale is cancelled, because Laba-rugi (Profit and loss) does not count them either. If the payment gateway still charges them, record that yourself.
- **A deposit is not a sale yet.** As long as the order is not fully paid, `is_sale` is `false` and the deposit is in `payments` with `kind` `deposit`.

## Deposits

| Event                                          | Debit                                        | Credit                                     |
| ---------------------------------------------- | -------------------------------------------- | ------------------------------------------ |
| Deposit received                               | Clearing and fees                            | Customer deposits                          |
| Order fully paid                               | Customer deposits, and clearing for the rest | Sales, tax and the others                  |
| Cancelled after full payment                   | Reverse the sale's journal                   | The deposit goes back to customer deposits |
| Deposit refunded, after a cancellation         | Customer deposits                            | Cash or bank, record it yourself           |
| Deposit kept by the shop, after a cancellation | Customer deposits                            | Other income, record it yourself           |

The API does not say whether the deposit of a cancelled order was refunded or kept. Ask the shop, then clear what is left in customer deposits.

## From clearing to bank

Sales fill the clearing accounts. The money arrives later, and its sources are in [Match money with the bank](/pos/integration/bank-matching).

| Event                                                        | From                                   | Debit                                          | Credit                                               |
| ------------------------------------------------------------ | -------------------------------------- | ---------------------------------------------- | ---------------------------------------------------- |
| A Saldo withdrawal arrives (`status` `paid`, date `paid_at`) | `withdrawals`                          | Bank `net_amount`, withdrawal fee `fee_amount` | Clearing of the methods that go into Saldo, `amount` |
| Saldo correction by Sepetak                                  | `balance/entries`, `kind` `adjustment` | That clearing account                          | Other income. Negative: reversed                     |
| An ojol app transfers money                                  | Bank statement                         | Bank                                           | Clearing OJOL                                        |
| The drawer is counted                                        | `cash-shifts`                          | Cash difference, if `difference` is negative   | Clearing CASH. Over: reversed                        |

Payments that go into Saldo (the balance held by Sepetak) are those with an `order_credit` row in `balance/entries`; `order_id` points to the order, `bill_number` to the table bill. The `amount` there already has the fee taken off, the same as `payments[].amount` − `payments[].fee`.

## Expenses

From the [list of expenses](/pos/integration/expenses), on the date `spent_on`:

| `kind`           | Debit                           | Credit                     |
| ---------------- | ------------------------------- | -------------------------- |
| `expense`        | Expense by `category`, `amount` | Accounts payable, `amount` |
| `stock_purchase` | Inventory, `amount`             | Accounts payable, `amount` |

Then each `payments[]` on the date `paid_on`: debit Accounts payable, credit bank or cash. For `source` `drawer`, the credit is Clearing CASH. That money also appears in the shift's `cash_moves`, so book it once. Pay (`payroll`) may already be booked by your payroll software.

An unpaid `receipt` bill can change its `amount` or be deleted when the business [corrects what arrived](/pos/integration/expenses). Compare it with what you have booked, then book the difference. Deleted: reverse all of it.

## The journal program

This program runs `sync.py` first, then books the difference between what should be there and what is already recorded. New orders, cancellations and late fees all take the same path, and running it twice doubles nothing.

```python title="journal.py"
from collections import Counter
from datetime import datetime
from zoneinfo import ZoneInfo
from sync import get, db, json, shops  # the file from /pos/integration/sales; copies first

BOOKS_OPEN_FROM = '2026-12-01'                 # the first day not closed yet

def journal(o):                                # account: rupiah, debit plus, credit minus
    j = Counter()
    if not o['is_sale']:                       # not fully paid or cancelled: only the deposit is left
        for p in o['payments']:
            if p['kind'] == 'deposit':
                j['Clearing ' + p['method']] += p['amount'] - p['fee']
                j['Payment fees'] += p['fee']
                j['Customer deposits'] -= p['amount']
        return j
    for p in o['payments']:
        j['Clearing ' + p['method']] += p['amount'] + p['cash_rounding'] - p['fee']
        j['Payment fees'] += p['fee']
        j['Cash rounding'] -= p['cash_rounding']
    if o['buyer_fee']:
        j['Clearing ' + o['payments'][-1]['method']] -= o['buyer_fee']
    if o['ojol']:
        j['Clearing OJOL'] -= o['ojol']['fee']
        j['Ojol commission'] += o['ojol']['fee']
    j['Tax payable'] -= o['tax_amount']
    j['Service income'] -= o['service_charge']
    j['Courier payable'] -= o['courier_cost']
    j['Other income'] -= o['unique_code']
    j['Sales'] -= o['sale_total'] - o['tax_amount'] - o['service_charge'] - o['courier_cost']
    assert sum(j.values()) == 0, o['number']
    return j

db.execute('CREATE TABLE IF NOT EXISTS journal (order_id TEXT, day TEXT, outlet TEXT, account TEXT, rupiah INTEGER)')
for shop_id in shops:
    zones = {outlet['id']: ZoneInfo(outlet['time_zone']) for outlet in get(f'/shops/{shop_id}/outlets')['data']}
    for (body,) in db.execute('SELECT body FROM copies WHERE list_path = ?', (f'/shops/{shop_id}/orders',)).fetchall():
        o = json.loads(body)
        booked = Counter(dict(db.execute(
            'SELECT account, SUM(rupiah) FROM journal WHERE order_id = ? GROUP BY account', (o['id'],))))
        expected = journal(o)
        diff = {a: expected[a] - booked[a] for a in {*expected, *booked} if expected[a] != booked[a]}
        if not diff:
            continue
        if o['is_sale']:
            day = o['sale_date']
        else:                                  # cancelled, or deposit received: the day in the outlet's time
            moment = o['cancelled_at'] if o['cancelled_at'] and booked else o['payments'][-1]['paid_at']
            day = datetime.fromisoformat(moment.replace('Z', '+00:00')).astimezone(zones[o['outlet_id']]).date().isoformat()
        day = max(day, BOOKS_OPEN_FROM)        # a closed month is not touched
        with db:
            db.executemany('INSERT INTO journal VALUES (?, ?, ?, ?, ?)',
                           [(o['id'], day, o['outlet_id'], a, n) for a, n in diff.items()])

for day, account, n in db.execute(
        'SELECT day, account, SUM(rupiah) n FROM journal GROUP BY day, account HAVING n != 0 ORDER BY day, n DESC'):
    print(day, f'{account:22}', f'{n:>12,}')
```

## One-week example

Manis Bakes, 14 to 20 December 2026, two outlets: Pusat and Stasiun.

| What happens                                                                        | What the API sends                                                                                  |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Monday, cash 47,300, the drawer takes 47,000                                        | `total` 47300, `cash_rounding` −300                                                                 |
| Monday, coffee 50,000 + service 2,500 + PB1, paid 30,000 in cash and 27,750 by QRIS | `sale_total` 57750, `service_charge` 2500, `tax_amount` 5250, two rows in `payments`                |
| Monday, a cake for 550,000. QRIS deposit 200,000, the rest in cash on Thursday      | Monday `is_sale` `false`, `deposit_paid` 200000. Thursday `sale_total` 550000, `sale_date` Thursday |
| Tuesday, QRIS 110,000, PPN 11% already included                                     | `tax_amount` 10901, `tax_added` 0                                                                   |
| Tuesday, cash 24,200, cancelled on Wednesday                                        | Tuesday `sale_total` 24200. Wednesday it arrives again: `is_sale` `false`, `sale_total` 0           |
| Tuesday, cash 33,000 without internet, arrives on Thursday                          | `sale_date` Tuesday, `synced_at` Thursday                                                           |
| Tuesday, QRIS deposit 100,000, order cancelled on Friday, deposit kept              | `is_sale` `false`, `deposit_paid` 100000, the deposit stays in `payments`                           |
| Wednesday, GoFood 120,000, commission 24,000                                        | `method` `OJOL`, `ojol.fee` 24000                                                                   |
| Wednesday, two table orders paid with one QRIS payment of 110,000                   | 44000 and 66000, the same `bill_number`, `fee` already split                                        |
| Friday, online 150,000 + courier 18,000, the buyer pays a fee of 4,000              | `total` 172000, `sale_total` 168000, `buyer_fee` 4000                                               |
| Friday, 1.25 kg at 160,000 + PB1 (restaurant tax)                                   | `qty` 1.25, `unit` `kg`, `line_total` 200000, `sale_total` 220000                                   |

Summed by `sale_date` and `outlet_id`, only where `is_sale` is `true`:

| Day, outlet      |  `sale_total` | `tax_amount` | `service_charge` | `courier_cost` |   Net revenue |
| ---------------- | ------------: | -----------: | ---------------: | -------------: | ------------: |
| Monday, Pusat    |       105,050 |        9,550 |            2,500 |              0 |        95,500 |
| Tuesday, Stasiun |       143,000 |       13,901 |                0 |              0 |       129,099 |
| Wednesday, Pusat |       230,000 |       10,000 |                0 |              0 |       220,000 |
| Thursday, Pusat  |       550,000 |       50,000 |                0 |              0 |       500,000 |
| Friday, Pusat    |       388,000 |       20,000 |                0 |         18,000 |       350,000 |
| **The week**     | **1,416,050** |  **103,451** |        **2,500** |     **18,000** | **1,294,599** |

The journal from the program above for that week:

| Account            |         Debit |        Credit |
| ------------------ | ------------: | ------------: |
| Clearing CASH      |       460,000 |               |
| Clearing QRIS      |       543,916 |               |
| Clearing EDC_DEBIT |       220,000 |               |
| Clearing BCA       |       168,000 |               |
| Clearing OJOL      |        96,000 |               |
| Ojol commission    |        24,000 |               |
| Payment fees       |         3,834 |               |
| Cash rounding      |           300 |               |
| Sales              |               |     1,292,099 |
| Tax payable        |               |       103,451 |
| Customer deposits  |               |       100,000 |
| Courier payable    |               |        18,000 |
| Service income     |               |         2,500 |
| **Total**          | **1,516,050** | **1,516,050** |
