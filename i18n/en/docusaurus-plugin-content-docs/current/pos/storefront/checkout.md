---
title: Checkout
description: From cart to order in three calls, with a code for the buyer and a track_token that comes only once.
sidebar_position: 6
---

# Checkout

Three calls, then the buyer pays:

| Call                           | What happens                              | Keep from the answer                           |
| ------------------------------ | ----------------------------------------- | ---------------------------------------------- |
| 1. `POST /checkout/draft`      | The server prices the cart                | `draft_id`, `total`, `otp_required`            |
| 2. `POST /checkout/otp/send`   | A code is sent to the buyer               | `channel`, `masked`, `expires_in_seconds`      |
| 3. `POST /checkout/otp/verify` | The code is checked, the order is created | `order`, `payment`, `track_token`, `track_url` |

After that, `GET /orders/track/{token}` gives the order status and how to pay for it.

**Your site never sends a price.** The cart holds only `product_id`, `variant_id` and `qty`; the server does the calculation.

## 1. Create a draft

```json
{
  "customer_name": "Budi",
  "contact": "budi@example.com",
  "phone": "08…",
  "address": "Jl. Melati 3",
  "city": "Bandung",
  "courier_code": "jne",
  "payment_method": "QRIS",
  "items": [{"product_id": "…", "qty": 2}]
}
```

- Shipping: `courier_code` in `flat` mode, or `shipping_quote_id` in `live` mode ([Shipping](/pos/storefront/shipping)).
- A draft is valid for 30 minutes, until `expires_at`. After that the answer is `409 draft_expired`: create it again.
- `409 quote_expired` means the shipping cost is more than six hours old, or the cart weight changed. Calculate the shipping cost again, then create the draft again.

### What to show the buyer

Use the numbers from the draft, do not calculate them yourself: `subtotal`, `discount_total`, `shipping_cost`, `shipping_discount`, `payment_fee`, `unique_code` and `total`. Hide the ones that are 0.

Is `preorder_lead_days` more than 0? Tell the buyer how long it takes before they pay. The order is sent all at once, so the longest time is the one used.

### Vouchers

Send the code as `voucher_code` in the draft. A voucher that is not valid does not make the draft fail. Read `voucher.applied`, and show `voucher.message` if it is `false`. `voucher.reason` gives the cause, for example `limit_reached`, `buyer_limit_reached`, `requirements_not_met` or `instore_only`.

A voucher can run out after the draft is created, and a limit per buyer is only known at verification. The answer is `409 voucher_limit`: create the draft again without the code.

## 2. Send the code

- Send it only when the buyer asks for it, for example with a button.
- Today the code goes by email. Read `channel`, do not assume it is always email.
- Is the code refused? Show that it was refused. The server does not say why.
- From a web page on your own domain, `otp_required` is always `true`.

## 3. Create the order

Send `draft_id` and `code`, with an `Idempotency-Key` header. Lost the answer? Send the same body again with the same number, and you get the first answer, with the header `Idempotent-Replay: true`. There is still only one order.

**`track_token` comes only once.** Keep it in the buyer's browser. A buyer who comes back from a payment page lands on `/lacak` without the token.

Next, show the [payment](/pos/storefront/payments).

## After the order is created

- Show `order.timeline` and `order.status_label` as they are. The shop, a payment or the system can change the status at any time.
- Since version `2026-10-20`, `order.fulfilment` says how the items reach the buyer: `ship` sent, `pickup` collected at the shop (only the courier with the code `pickup`; any other code reads `ship`), `dine_in` at a table, `takeaway` packed to go, or `now` handed over right away. Treat any other value as `now`.
- Since the same version, `points_used`, `points_discount` and `points_earned` are customer points. Only show them; points cannot be spent through this API.
- Has the buyer lost the link? `POST /orders/lookup/otp/send`, then `/orders/lookup/otp/verify`, shows their last 20 orders. That list has no `track_token`, so to open one order the buyer uses the link in their confirmation email.

## When the shop is on holiday

The catalogue can still be opened, and `/storefront/config` does not mention the holiday. Draft, send code and verify answer `409 store_closed`; show `message`, which names the reopening day if the shop has set it. Existing orders can still be tracked and paid.
