---
title: Orders from GoFood or your own website
description: Record orders whose money you already received outside Sepetak, so they reach the kitchen, the stock and the reports. From GoFood, a marketplace or your own website.
sidebar_position: 31
---

# Orders from GoFood or your own website

The buyer has already paid somewhere else. Your system receives the order, then records it in Sepetak with `POST /shops/{shop}/orders` and `pay_by` `paid`. Needs the rights **Pesanan** (Orders) and **Pembayaran dari luar** (Outside payments).

| Included                                                        | Not included                                               |
| --------------------------------------------------------------- | ---------------------------------------------------------- |
| Sales report, Laba-rugi (Profit and loss) and tax               | The cash drawer and the cash shift in Kasir (the till app) |
| Stock, also the ingredients of its recipe                       | Saldo, so it is not withdrawn                              |
| Layar Pesanan (Orders screen), if the items are not handed over | The shop's promotions and vouchers                         |
| Customer points, if there is a phone number and no app          | A confirmation email to the buyer                          |

## Through an app or straight to the bank account

Fill in one of these in `payment`, not both:

| The money                                                      | Write                                                                                                    |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Is held by an app: GoFood, GrabFood, ShopeeFood, a marketplace | `app`. The app's cut goes in `fee`; without it, it is worked out from the commission the shop owner set. |
| Goes to the shop's own bank account                            | `method`: `TRANSFER`, `QRIS_STATIC`, `EDC_DEBIT` or `EDC_CREDIT`                                         |

The app IDs are in `apps` in `GET /shops/{shop}`. You can still use one with `on` `false`: that is only its button in Kasir. Is Tokopedia or "Website" not there yet? The shop owner adds it in **Pengaturan › Pembayaran** (Settings › Payments). A wrong ID is answered with `400 unknown_app`, with the list of right ones.

Cash cannot be recorded here. Cash is received at Kasir.

## The program

This program sends one order. It is enough to name the items by their SKU in Sepetak. Run it twice and there is still one order.

```python title="gofood.py"
import sys, time
from sync import API, requests, session, shops  # the file from /pos/integration/sales; copies first

GOFOOD = {'order_no': 'F-7781', 'cut': 9600,           # from your system
          'goods': [{'sku': 'KSG-R', 'pieces': 2, 'each': 24000}]}

shop = f'/shops/{shops[0]}'

order = {
    'external_id': 'gofood-' + GOFOOD['order_no'],
    'pay_by': 'paid',
    'payment': {'app': 'gofood', 'fee': GOFOOD['cut']},
    'customer': {'name': GOFOOD['order_no']},   # what the kitchen calls out, not the buyer's name
    'lines': [{'sku': i['sku'], 'qty': i['pieces'], 'unit_price': i['each']} for i in GOFOOD['goods']],
    'expected_total': sum(i['pieces'] * i['each'] for i in GOFOOD['goods']),
}
for wait in (2, 4, 8, 16, 0):
    try:
        r = session.post(API + shop + '/orders', json=order, timeout=30)
    except requests.RequestException as e:                   # answer lost: send it again, with the same body
        problem, pause = str(e), wait
    else:
        if r.status_code in (200, 201):
            print(r.json()['number'], r.json()['total'], 'new:', r.headers['X-Changed'])
            sys.exit()
        problem, pause = f'{r.status_code} {r.text}', int(r.headers.get('Retry-After', wait))
        if r.status_code != 429 and r.status_code < 500:
            break                                            # fix it first, then you can use the number again
    if wait:
        time.sleep(pause)
sys.exit(problem)
```

## From your own website

The money goes to the shop's bank account and the buyer collects the items, so the name and phone number are required:

```json
{
  "external_id": "web-20931",
  "pay_by": "paid",
  "payment": {"method": "TRANSFER", "paid_at": "2026-12-21T05:00:00Z"},
  "customer": {"name": "Rina", "phone": "081234567891"},
  "lines": [{"sku": "KUE-01", "qty": 1, "unit_price": 120000}],
  "discount_total": 10000,
  "expected_total": 110000
}
```

Already shipped or handed over? Add `"collected": true`. The order is recorded as a sale, without going to Layar Pesanan. You cannot book a courier through the API, so arrange the delivery yourself.

## Prices and tax

- `unit_price` is the price of one item on your side, with toppings already included. The shop's price is not used.
- `expected_total` is the sum of all lines minus `discount_total`. A difference of even one rupiah is answered with `409 price_changed`, and `details.total` gives our result.
- `discount_total` is only the discount the shop pays for. Do not subtract a discount paid by the app, because the shop still receives that money.
- **The shop's tax is treated as already in your price.** Does your price not include tax yet? Send `"prices_include_tax": false`: the shop's tax and service charge are added, and `expected_total` must include them.
- Is the total five times the shop's price or more? `409 confirm_needed`. Usually there is one zero too many. Ask a person to check it before you send `"confirm": true`.

## Good to know

- **Does the shop have more than one outlet? Fill in `outlet_id`**, because it decides which stock and kitchen are used. Without it, the outlet that sells online is used, or the first outlet.
- Items are named by `sku` or `product_id`, one of the two. An archived product is only found by its ID. An unknown SKU refuses the whole order, and `details.lines` names the line.
- **Stock can go negative.** The buyer has already paid, so the order still goes in even if there is not enough stock, the product is hidden or archived, or the shop is on holiday.
- `payment.paid_at` decides the day in Laporan (Reports), at most 8 days ago. `synced_at` says when the order arrived.
- **Orders with `app`: fill `customer.name` with the app's order number, not the buyer's real name.** These orders are not linked to customer data. If the buyer later asks to have their data deleted, the name here will not be found. The phone number is not saved either.
- Is your price above the shop's price? Customer points are worked out from the shop's price.
- `409 kitchen_unreachable`: the outlet uses a Komputer kasir (Till computer), which cannot show this order in the kitchen yet. Tell the kitchen in another way, then send it with `"collected": true`.

## Cancel

`POST /shops/{shop}/orders/{id}/cancel` takes the sale out of Laporan and takes back its points. Returning the money is your job.

```json
{"reason": "Buyer cancelled", "restock": false}
```

- `restock` `false` means the items do not go back into stock, for example food that is already made. Without it, the stock goes back.
- Only until the end of the month of the payment, by outlet time. After that the answer is `409 month_closed`, because the tax may already be reported. Record the refund in your own system.
- The cancellation is recorded in `GET /shops/{shop}/reports/corrections` as `sale_void`, with the name of your key and the reason.
- You cannot return only one item. Cancel the order, then send the rest with a new `external_id`.

Is the kitchen done? Mark it [ready and collected](/pos/integration/edit-order#ready-and-collected).
