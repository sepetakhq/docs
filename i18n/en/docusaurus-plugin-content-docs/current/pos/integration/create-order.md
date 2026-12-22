---
title: Create an order
description: From the menu to an order the buyer collects at the shop, paid by link or at Kasir. For a WhatsApp bot or your own app.
sidebar_position: 30
---

# Create an order

For a WhatsApp bot or your own app: the buyer orders with you, then collects at the shop. Needs the right **Pesanan** (Orders).

Have you already received the money somewhere else? Read [Orders from GoFood or your own website](/pos/integration/outside-orders). Is the buyer sitting at a table? Read [Tables and reservations](/pos/integration/tables).

The shop must turn on Kasir (the till app), Layar Pesanan (Orders screen) and Ambil nanti (Pickup orders) in **Pengaturan › Fitur toko** (Settings › Shop features), plus Link bayar (Pay link) for payment by link. Is one of them off? You can still read the menu, but quotes and orders are answered with `409`, for example `409 pickup_off`. Pickup orders can also be turned off for one outlet, in Pengaturan › Outlet (Settings › Outlets).

1. **Menu**: `GET /shops/{shop}/menu` gives what can be ordered now at one outlet, with the price after promotions in `unit_price`. **Tax and service charge are not included yet**: `taxes` with `inclusive` `false` and `service_charge` are added on top. Tell the buyer from the start.
2. **Quote**: `POST /shops/{shop}/orders/quote` gives the total, with service and tax. It saves nothing.
3. **Create**: after the buyer agrees, `POST /shops/{shop}/orders` with the `expected_total` from step 2.
4. **Follow**: [see below](#following-orders).

```python title="order.py"
import sys
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
def send(path, body):
    r = session.post(API + shop + path, json=body, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r

menu = get(shop + '/menu')
coffee = next(p for p in menu['products'] if p['name'] == 'Kopi Susu Gula Aren' and p['orderable'])
size = next(v for v in coffee['variants'] if v['orderable'])
lines = [{'product_id': coffee['id'], 'variant_id': size['id'], 'qty': 2, 'note': 'less sugar'}]

quote = send('/orders/quote', {'outlet_id': menu['outlet_id'], 'pay_by': 'link', 'lines': lines}).json()
print('Total', quote['total'])                 # ask the buyer

order = {
    'external_id': 'wabot-' + (sys.argv[1] if len(sys.argv) > 1 else '1'),  # your number, used once
    'pay_by': 'link',
    'outlet_id': menu['outlet_id'],
    'customer': {'name': 'Nadia', 'phone': '081234567890'},
    'lines': lines,
    'expected_total': quote['total'],
}
r = send('/orders', order)
print(r.status_code, r.json()['number'], r.json()['track_url'])   # send this link to the buyer
r = send('/orders', order)                     # answer lost? send it again, with the same body
print(r.status_code, r.json()['number'], 'created again:', r.headers['X-Changed'])
```

You can also name the items in `lines` by `sku` only, without an ID.

## Modifiers

Products with `modifier_groups` in the menu ask a question first, for example the type of milk. Send the ID of the answer in the line. `required` `true` means it must be answered, and `max` is the largest number of answers:

```json
{
  "outlet_id": "…",
  "pay_by": "at_pickup",
  "lines": [{"product_id": "…", "qty": 1, "modifiers": [{"id": "…"}]}]
}
```

## How to pay

| `pay_by`    | The buyer                                                                                                       | The shop starts making it | If it does not go through                                        |
| ----------- | --------------------------------------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------- |
| `link`      | Pays on the `track_url` page                                                                                    | After the money arrives   | Expires by itself, after 24 hours if `expires_hours` is not set  |
| `at_pickup` | Pays at Kasir when collecting, or by a transfer that [you record](/pos/integration/edit-order#record-a-payment) | At once                   | Never expires. [Cancel it](/pos/integration/edit-order) yourself |

`deposit` asks for a deposit first on the link. `ready_by` is shown to the buyer as a promise, so agree on it with the shop first.

Does the buyer have a voucher code? Send `voucher_code` when you ask for the quote and when you create the order ([how](/pos/integration/promotions#voucher-codes-on-an-order)).

## Following orders

Read the [list of orders](/pos/integration/sales) with a cursor. One call every few seconds is enough for all orders at once, and each step sends the order again.

| What happens          | What is filled in             | `status`                 |
| --------------------- | ----------------------------- | ------------------------ |
| The order is created  | `expires_at` for `link`       | `awaiting_payment`       |
| The deposit arrives   | `deposit_paid` is more than 0 | `awaiting_payment`       |
| Paid in full          | `paid_at`                     | `completed`              |
| Ready to collect      | `ready_at`                    | Does not change          |
| Collected             | `collected_at`                | `completed`              |
| Cancelled, or expired | `cancelled_at`                | `cancelled` or `expired` |

**`completed` means paid in full, not collected.** Check from the last step back: cancelled, collected, ready, then paid. With `at_pickup`, the order is ready before it is paid.

`kitchen_status` tells you about the work in the kitchen: `new`, `preparing`, `ready`, then `done`. It is `null` while a `link` order is not paid yet.

Did the buyer lose the pay link? `GET /shops/{shop}/orders/{id}/pay-link` answers with the same address and the amount still due. It needs the right **Data pelanggan** (Customer data).

## Good to know

- Is the shop on holiday? `closed` in the menu is `true`, and orders are answered with `409 store_closed`. `closed_until` says until when, if the shop filled it in. The daily opening hours are only text for people to read, `opening_hours` in the list of outlets; orders outside those hours are still accepted.
- **`external_id` is your number**, and it is kept forever. Do not put the buyer's name or phone number in it; the phone number on that order is refused there. An order that is cancelled or expired needs a new number.
- Did the total change since the quote? `409 price_changed` gives the new `details.total`. Ask the buyer again.
- Is an item sold out? `409 items_unavailable` names the line and how many are left. A line that is written wrong is answered with `400 invalid_lines`.
- A required modifier that is not chosen, or a wrong choice, is answered with `400 invalid_lines`, and `group_name` names the question. An option that has just sold out is answered with `409 items_unavailable`.
- `track_url` is always the same each time the same request is sent again.
- Sepetak sends only one email, when the order is ready to collect. Confirming the order is your job.
- One order holds at most 50 lines and 99 per item. For more than that, split it into several orders.
