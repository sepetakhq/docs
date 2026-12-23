---
title: Change stock
description: Add and subtract stock, or send the result of a count, without breaking sales that are going on.
sidebar_position: 23
---

# Change stock

Needs the right **Stok** (Stock). There are two ways, and the difference matters because the shop keeps selling while you send.

| What you know                     | Use                                    | Example             |
| --------------------------------- | -------------------------------------- | ------------------- |
| How many came in or went out      | `POST /shops/{shop}/stock/adjustments` | 24 items arrived    |
| How many there are, after a count | `POST /shops/{shop}/stock/counts`      | 40 are on the shelf |

Use the first one if you can. A difference is always right, no matter how much is sold at the same moment.

Are the items moving to another outlet? Use a [transfer](/pos/integration/transfers). Made from ingredients? Use [production](/pos/integration/recipes).

Both are for one outlet and at most 100 items per call. All lines are saved, or none.

## Stock in and out

```sh title="stock-in.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/stock/adjustments" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -H "Idempotency-Key: PO-118" \
  -d "{
    \"outlet_id\": \"$SEPETAK_OUTLET\",
    \"reason\": \"receive\",
    \"note\": \"PO-118\",
    \"lines\": [{\"sku\": \"KSG-R\", \"delta\": 24}, {\"sku\": \"KSG-L\", \"delta\": 12}]
  }"
```

- `reason`: `receive` for incoming items, `waste` for damaged or lost ones, `adjust` for anything else, such as sold in another system.
- You can name the item by `sku`, or by `product_id`, plus `variant_id` for a variant.
- `delta` uses the selling unit: `1.25` for 1.25 kg, `-2` to subtract 2.
- `unit_cost` on `receive` also changes the cost of the item. It needs the right **Harga modal & resep** (Cost & recipes).

## Idempotency-Key

Required on both calls. It holds your document number, 1 to 100 characters: `PO-118`, `hitung-2026-12-20`.

Was the answer lost? Send the same body again with the same number. The answer is `200` with the first result, and the stock is not added twice.

**Save the request body before you send it, then resend exactly what you saved.** A body that is built again can easily differ, and then the answer is `422 idempotency_key_reused`:

| Counts as the same               | Counts as different                       |
| -------------------------------- | ----------------------------------------- |
| Different field order and spaces | Different line order                      |
| `3` and `3.0`                    | A `sku` with other upper or lower case    |
|                                  | Extra fields, also those that hold `null` |
|                                  | A new `movements_cursor` or `counted_at`  |

Another change uses another number. A random number that is made again on each try protects nothing.

## Count results

`qty` is what is free to sell. Do not count items for online orders that have not been shipped.

Say when the number was right, in one of two ways:

- **`counted_at`** for a person who counts the shelf: the time of the count, at most 24 hours ago. What is sold or comes in after that time is still taken into account, so record incoming items before you start counting. A time without fractions of a second means the end of that second.
- **`movements_cursor`** for a warehouse system that has its own numbers from the list of movements: the last `next_cursor` that is already in your number.

```sh title="count.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/stock/counts" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -H "Idempotency-Key: hitung-2026-12-20" \
  -d "{
    \"outlet_id\": \"$SEPETAK_OUTLET\",
    \"counted_at\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"lines\": [{\"sku\": \"KSG-R\", \"qty\": 40}]
  }"
```

A line with `applied` `false` and `reason` `newer_count` is left alone, because someone counted it after you. A Kasir (the till app) without internet has not sent its sales yet, so connect it before you count.

## Sold out today

`POST /shops/{shop}/stock/sold-out` marks up to 100 products as sold out at one outlet, the same as **Habis hari ini** (Sold out today) in Kasir. The stock number does not change.

```json
{"outlet_id": "…", "sold_out": true, "lines": [{"sku": "RTW"}]}
```

- The mark goes away by itself at midnight, outlet time. `false` puts the product back on sale now.
- If you send it again after midnight, the new day is the one marked.
- Only for whole products. For one variant, set its stock to 0.

## Movements

`GET /shops/{shop}/stock/movements` has every item in and out once, with a [cursor that works the same way](/pos/integration/sales). Movements never change; a cancellation is a new movement.

What you write yourself comes back here with `ref_type` `api` and a `ref_id` equal to the `id` in the answer to your write. Skip it so it is not counted twice.

The business can correct what arrived after receiving it, on a transfer or a [purchase order](/pos/integration/purchases). The correction is a new movement with `ref_type` `receipt_fix`:

| `reason`      | `ref_id` points to           |
| ------------- | ---------------------------- |
| `transfer_in` | The ID of the transfer       |
| `receive`     | The ID of the purchase order |

Its `delta` can be below 0, although its `reason` is `receive` or `transfer_in`. Do not take those two to always mean items coming in.

### Opening balance

The first read only goes back as far as the history of the shop's plan, so adding up `delta` alone can fall short. The opening balance of each item at each outlet:

- It has movements: `balance_after` − `delta` of the first movement you receive.
- It has no movements: `available` in the [stock list](/pos/integration/products). The number has not changed in that time.

### Matching every night

The request body is saved first, so a program that dies halfway sends the same thing when it runs again.

```python title="warehouse.py"
import sys, time
from datetime import date
from sync import API, get, db, json, requests, copy_list, session, shops

shop = f'/shops/{shops[0]}'
moves = shop + '/stock/movements'
doc_key = f'gudang-{date.today()}'
db.execute('CREATE TABLE IF NOT EXISTS outbox (doc_key TEXT PRIMARY KEY, body TEXT)')

def build():
    copy_list(moves)                           # until has_more is false
    cursor = db.execute('SELECT cursor FROM positions WHERE list_path = ?', (moves,)).fetchone()[0]
    outlet = next(o['id'] for o in get(shop + '/outlets')['data'] if o['active'])
    body = json.dumps({'outlet_id': outlet, 'movements_cursor': cursor,
                       'lines': [{'sku': 'KSG-R', 'qty': 38}]})  # the number from your warehouse
    with db:
        db.execute('INSERT INTO outbox VALUES (?, ?)', (doc_key, body))
    return body

for _ in range(10):
    saved = db.execute('SELECT body FROM outbox WHERE doc_key = ?', (doc_key,)).fetchone()
    try:
        r = session.post(API + shop + '/stock/counts', timeout=30, headers={'Idempotency-Key': doc_key},
                         data=saved[0] if saved else build())
    except requests.RequestException:          # answer lost: resend what was saved
        time.sleep(5)
        continue
    if r.status_code in (200, 201):
        print(r.status_code, r.json()['lines'])
        sys.exit()
    if r.status_code < 500 and r.status_code != 429:
        if r.json()['error']['code'] != 'cursor_not_ready':
            break
        with db:                               # nothing is saved at Sepetak yet: build it again
            db.execute('DELETE FROM outbox WHERE doc_key = ?', (doc_key,))
    time.sleep(5)
sys.exit(r.text)
```
