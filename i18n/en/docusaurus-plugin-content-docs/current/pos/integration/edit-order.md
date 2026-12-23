---
title: Change an order
description: Mark an order as shipped, paid, ready or collected, change its pickup time, and cancel it.
sidebar_position: 33
---

# Change an order

Needs the right **Pesanan** (Orders). All calls on this page answer with the order as it is now, the same as `GET /shops/{shop}/orders/{id}`.

```sh title="ship.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_ORDER/ship" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"awb": "JNE0012345678"}'
```

```sh title="done.sh"
curl -s -X POST "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_ORDER/complete" \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

```sh title="cancel.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_UNPAID/cancel" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"reason": "Buyer cancelled"}'
```

| Call                                      | For orders that are                                                                                   | What happens                                                                                               |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `POST /shops/{shop}/orders/{id}/ship`     | From the online shop, already paid (`processing`). Also to correct a tracking number                  | Becomes `shipped`, the buyer gets an email. Does not book a courier. `fulfilment` `pickup`: without `awb`. |
| `POST /shops/{shop}/orders/{id}/complete` | `shipped`                                                                                             | Becomes `completed`. Not required: it completes by itself after 14 days.                                   |
| `POST /shops/{shop}/orders/{id}/pay`      | Created through the API, not paid yet                                                                 | Paid in full                                                                                               |
| `POST /shops/{shop}/orders/{id}/ready`    | On Layar Pesanan (Orders screen) (`kitchen_status` is not `null`)                                     | Ready. The buyer of a pickup order gets one email, if there is an email address                            |
| `POST /shops/{shop}/orders/{id}/collect`  | Pickup or from a delivery app (ojol), already paid. Not table or online shop orders                   | Handed over                                                                                                |
| `PATCH /shops/{shop}/orders/{id}`         | Pickup, not collected yet                                                                             | Changes `ready_by`, or the name and phone number of the person who collects it. The buyer is not told      |
| `POST /shops/{shop}/orders/{id}/cancel`   | Not paid at all, or with a payment [recorded through the API](/pos/integration/outside-orders#cancel) | Becomes `cancelled`, the stock goes back. It cannot be undone.                                             |

The contents of an order cannot be changed. Cancel it, then create a new one.

Did you not save the ID of an order you created? Send the request that created it again, with the same body: the answer is that order, complete with its `id`.

## Ready and collected

This program follows one pickup order to the end: created, paid by transfer, ready, then handed over. Run each step when it happens, not all at once as here.

```python title="pickup.py"
import sys
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
def send(path, body=None):
    r = session.post(API + shop + '/orders' + path, json=body, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

coffee = next(p for p in get(shop + '/menu')['products'] if p['name'] == 'Kopi Susu Gula Aren')
o = send('', {'external_id': 'app-501', 'pay_by': 'at_pickup',
              'customer': {'name': 'Rina', 'phone': '081234567891'},
              'lines': [{'product_id': coffee['id'], 'variant_id': coffee['variants'][0]['id'], 'qty': 1}]})
print(o['number'], 'due:', o['amount_due'])

o = send(f"/{o['id']}/pay", {'method': 'TRANSFER'})           # you have seen the money in the shop's bank account
print('Paid', o['paid_at'], o['kitchen_status'])
o = send(f"/{o['id']}/ready")
print('Ready', o['ready_at'])
o = send(f"/{o['id']}/collect")
print('Collected', o['collected_at'])
```

An order can be handed over without being marked ready first. One that is not paid is refused, `409 pay_at_kasir`. Only the shop can move it back to an earlier step, on Layar Pesanan.

## Record a payment

`pay` is for money that reached the shop **outside Sepetak**: `TRANSFER`, `QRIS_STATIC` (the shop's QRIS), `EDC_DEBIT` or `EDC_CREDIT`. It needs the right **Pembayaran dari luar** (Outside payments).

- You do not send an amount. What is recorded is always everything still due, `amount_due`.
- It goes into Laporan (Reports), not into the cash drawer or Saldo.
- Only for orders created through the API. Orders from Kasir (the till app) are paid at Kasir, and transfers for online shop orders are confirmed [in another way](/pos/integration/bank-matching#buyer-transfers).
- A QR or virtual account the buyer has open is withdrawn first. Did the buyer already pay there? The answer is `409 order_paid`, and the money you received has to be returned.
- When everything on a table order is paid, its table is free again.

Recorded by mistake? `cancel` cancels an order whose payment was recorded through the API ([the rules](/pos/integration/outside-orders#cancel)).

## Repeating and correcting

Sending the same call twice is safe, and so are `pay`, `ready` and `collect`. The `X-Changed` header is `true` if that call made the change, `false` if it was already so.

A tracking number has 4 to 40 letters, digits and hyphens, with at most one space. A word of more than 4 letters must contain a digit: `JNE0012345678`, or `KURIR1` for your own courier. Anything else is answered with `400 invalid_awb`, with a `message` you can show to the shop's people.

Is the tracking number wrong? Call `ship` again with the right one. This also works after the order is `completed`. While it is still `shipped`, the buyer gets an email for the first three corrections; otherwise it is saved without an email. A difference in upper and lower case does not count as a correction.

When you cancel, a QR or virtual account the buyer has open is withdrawn first. Was it already paid? The order goes on and the answer is `409 order_paid`.

`409 order_changed` means someone else changed the order at the same moment. Read it again, then decide again.

## What stays in the backoffice

- Cancelling an order that was paid through Sepetak or at Kasir, has a deposit, or whose buyer says they already made a transfer. A person needs to look at the money.
- Cancelling a Kasir sale, and a table order that is not paid yet (`409 void_required`). A table order whose payment was recorded through the API can be cancelled.

The full list is on the [first page](/pos/integration#what-the-api-cannot-do).
