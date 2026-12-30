---
title: Transfers between outlets
description: Send items from one outlet to another, receive what arrives, and find what is missing.
sidebar_position: 25
---

# Transfers between outlets

Needs the right **Stok** (Stock) to send and receive. Reading needs no right.

| `status`    | The items                           | Next                                        |
| ----------- | ----------------------------------- | ------------------------------------------- |
| `draft`     | Have not moved                      | `POST /shops/{shop}/transfers/{id}/send`    |
| `sent`      | Left the sending outlet, on the way | `POST /shops/{shop}/transfers/{id}/receive` |
| `received`  | Are in the receiving outlet         | Done. Returning items is a new transfer     |
| `cancelled` | Are back in the sending outlet      | Done                                        |

`POST /shops/{shop}/transfers/{id}/cancel` cancels a `draft` and calls back one that is still `sent`.

```python title="transfer.py"
import sys
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
def send(path, body, **header):
    r = session.post(API + shop + path, json=body, headers=header, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

outlets = [o for o in get(shop + '/outlets')['data'] if o['active']]
if len(outlets) < 2:
    print('This shop has only one outlet.')
    sys.exit()

t = send('/transfers', {'from_outlet_id': outlets[0]['id'], 'to_outlet_id': outlets[1]['id'], 'send': True,
                        'lines': [{'sku': 'KSG-R', 'qty': 6}]},
         **{'Idempotency-Key': 'SJ-0412'})                # your delivery note number, not today's date
print('Sent', t['id'], t['sent_at'])

t = send(f"/transfers/{t['id']}/receive", {'lines': [{'id': i['id'], 'qty': i['qty'] - 1} for i in t['lines']]})
for i in t['lines']:                                          # one broke on the way
    print(i['name'], 'sent:', i['qty'], 'received:', i['qty_received'])
```

- `"send": true` in `POST /shops/{shop}/transfers` sends it at once. Without it, it becomes a `draft`. The contents of a draft cannot be changed: cancel it, then create it again.
- The sending outlet cannot send more than its stock: `409 insufficient_stock` names the line, and nothing is sent.
- Did everything arrive? Receive it with the body `{}`. Is something missing? List **all** lines with the quantity that arrived. What is missing goes into no stock at all.
- **The same transfer counts only once**, even if it is received in two systems. The second one is answered with `X-Changed` `false`, or `409 transfer_moved` if the quantities differ.

## Requests from another outlet

`requested` `true`: the receiving outlet asked for the items (**Minta dari outlet lain**, Ask another outlet), and `qty_requested` on each line is what was asked. While it is still a `draft`, the sending outlet has not agreed, and `send` sends everything asked. **Do not send every `draft` automatically.** In the backoffice, the sender can lower the quantities: `qty` 0 means that line was not sent.

## Corrected quantities

After `received`, the business can correct `qty_received` in the backoffice. The transfer arrives again through the cursor, so replace your copy. The stock shows up as a [`receipt_fix`](/pos/integration/edit-stock#movements) movement.

## Copying transfers

`GET /shops/{shop}/transfers` uses a [cursor](/pos/integration/sales), and `GET /shops/{shop}/transfers/{id}` reads one. In the list of [stock movements](/pos/integration/edit-stock#movements), `ref_id` points to the ID of the transfer. Do not count the same items from both lists.
