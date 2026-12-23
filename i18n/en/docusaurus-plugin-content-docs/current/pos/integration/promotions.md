---
title: Promotions and vouchers
description: Create promotions and voucher codes from your system, check a code in the cart, and stop them when they are over.
sidebar_position: 42
---

# Promotions and vouchers

Changing them needs the right **Promo & poin** (Promotions & points). A voucher is a promotion that has a `code`.

```sh title="new-voucher.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/promotions" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -H "Idempotency-Key: kampanye-hemat20" \
  -d '{
    "name": "Hemat akhir bulan",
    "discount_on": "order",
    "percent": 20,
    "max_discount": 25000,
    "min_subtotal": 50000,
    "code": "HEMAT20",
    "max_uses": 200
  }'
```

- `discount_on` says what is discounted: `products`, `order` or `shipping`. Fill in `percent` or `amount`, not both.
- `POST /shops/{shop}/promotions` creates one promotion. Without `starts_at`, the promotion **starts at once**. Do you want a person to check it first? Send `"enabled": false`.
- Only for certain items? Fill in `product_ids` or `category_keys` with `discount_on` `products`. A voucher cannot use `products`.
- Does it run for a time from now, for example a week? Work out `ends_at` once and save it. If you work it out again on a retry, the body changes and the answer is `422 idempotency_key_reused`.
- Does an item become Rp 0? `409 confirm_needed`, and nothing is saved yet. Show `details.items` to someone at the shop before you send `"confirm": true`.

## Voucher codes on an order

[Get a quote first](/pos/integration/create-order) with `voucher_code`. A code that is not valid does not make the quote fail: `voucher.applied` is `false`, and you can show `voucher.message` as it is.

```sh title="check-voucher.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/quote" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d "{
    \"pay_by\": \"at_pickup\",
    \"voucher_code\": \"HEMAT20\",
    \"lines\": [{\"product_id\": \"$SEPETAK_PRODUCT\", \"variant_id\": \"$SEPETAK_VARIANT\", \"qty\": 3}]
  }"
```

An order with a code that is not valid is refused, `409 voucher_refused`. Tell the buyer, then send it without the code.

- Orders through the API are priced as in Kasir (the till app). Promotions with `sell_on` `online` do not apply.
- The same goes for every voucher with `max_uses_per_customer`, because nothing proves yet who the buyer is.
- Your program has an allowance of 500 wrong codes per hour per shop, separate from guests who order at a table. Past that, all codes, wrong or right, are answered as not valid until the allowance is back.

## Changing and stopping

`PATCH /shops/{shop}/promotions/{id}` changes only the fields you send. Do you want to end a voucher for good? Send `ends_at` with the time now: buyers are told that the code has ended.

| Send                 | What happens                                                |
| -------------------- | ----------------------------------------------------------- |
| `{"enabled": false}` | Stops for now                                               |
| `{"archived": true}` | Archived. Nothing deletes a promotion; its code stays taken |
| `{"ends_at": "…"}`   | Ends at that time. Orders already created keep its price    |

## Reading

`GET /shops/{shop}/promotions` has all of them, also the archived ones, with a [cursor](/pos/integration/sales). Promotions start and end by the clock, without a notice of the change. Do you need the price right now? Read `GET /shops/{shop}/menu`.

`GET /shops/{shop}/promotions/{id}` adds `uses`, how many orders used it. `code` is `null` without the right **Promo & poin**, because a code that is not used yet is the same as money. The same goes for `voucher_code` on an order.

**At most 200 promotions and vouchers that are not archived.** Do not create one voucher for each buyer. Use one code with `max_uses`, and `max_uses_per_customer` 1 for the online shop.
