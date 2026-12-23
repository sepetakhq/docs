---
title: Suppliers and purchase orders
description: Copy the business's suppliers and purchase orders, then match them with the bills and the goods that came in.
sidebar_position: 26
---

# Suppliers and purchase orders

Needs the right **Pemasok & pesan barang** (Suppliers and purchase orders, `purchases`), which is off on older keys. Reading only: nothing can be written yet.

This program copies both, then prints the orders still waiting for their goods.

```python title="purchases.py"
from sync import db, json, copy_list, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
for name in ('suppliers', 'purchase-orders'):
    copy_list(f'{shop}/{name}')

def saved(name):
    rows = db.execute('SELECT body FROM copies WHERE list_path = ?', (f'{shop}/{name}',))
    return [json.loads(body) for (body,) in rows]

suppliers = {s['id']: s['name'] for s in saved('suppliers')}
for p in sorted(saved('purchase-orders'), key=lambda p: p['number']):
    if p['status'] != 'sent':
        continue
    print('No.', p['number'], suppliers.get(p['supplier_id']))
    for i in p['lines']:
        print('  ', i['name'], i['variant'] or '', i['qty'], i['unit'])
```

## Copying

- `GET /shops/{shop}/suppliers` and `GET /shops/{shop}/purchase-orders` use a [cursor that works the same way as for orders](/pos/integration/sales). Save by `id`, replacing the whole row.
- `GET /shops/{shop}/suppliers/{id}` and `GET /shops/{shop}/purchase-orders/{id}` read one.
- Archived suppliers are sent too, with `archived_at` filled in.
- The first read of purchase orders only goes back as far as the history of the business's plan.
- They can be read on every plan, also while **Pemasok & pesan barang** is switched off.
- `unit_cost` and `received_cost` hold `null` without the right **Harga modal & resep** (Cost and recipes). `note` holds `null` without **Data pelanggan** (Customer data).

## Status

| `status`    | In the backoffice                       |
| ----------- | --------------------------------------- |
| `draft`     | Draf (Draft)                            |
| `sent`      | Menunggu barang (Waiting for the goods) |
| `received`  | Diterima (Received)                     |
| `cancelled` | Dibatalkan (Cancelled)                  |

If a delivery is short and the rest is still expected, the rest becomes a new purchase order. Its `follows_id` points to the old one.

## Lines

- `qty` is what was ordered, `qty_received` what arrived. `qty` 0: the item arrived without being ordered.
- The business can correct `qty_received` after receiving. The purchase order then arrives again through the cursor.
- A price on a line is the price of one unit, rounded to rupiah. A pack price that does not divide evenly makes `qty` × price miss by a few rupiah, so **do not add them up to get the bill**.

## Bills and goods in

| What you look for | Where it is                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| The bill          | The [expense](/pos/integration/expenses) whose `ref_id` equals the `id` of the purchase order. Needs **Keuangan** (Finance) |
| The goods in      | The [stock movements](/pos/integration/edit-stock#movements) with `ref_type` `receipt` and that same `ref_id`               |

A received purchase order can be without a bill: the business has not filled in its total. The expense appears once it is filled in.
