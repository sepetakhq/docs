---
title: Products and stock states
description: When the buy button is on, how to read pre-order and unlimited stock, variants, crossed-out prices, and items sold per kg.
sidebar_position: 4
---

# Products and stock states

## Can it be bought or not

**Read `availability`. Do not work it out yourself from `stock`.** The server has already checked the stock, the sale schedule and the shop's sold-out mark.

| `availability` | Show                               |
| -------------- | ---------------------------------- |
| `available`    | The buy button                     |
| `scheduled`    | "On sale from …", from `sell_from` |
| `ended`        | The sale has ended                 |
| `sold_out`     | Sold out                           |

`sold_out` is `true` for `ended` and `sold_out`. `sell_from` and `sell_until` are only for display; they are absent when the product has no schedule.

### When stock means nothing

- **Pre-order** (`preorder: true`): made after it is ordered. `preorder_lead_days` is how many days it takes after payment; `0` means the shop promises no time.
- **Unlimited stock** (`unlimited_stock: true`): sold without counting.

For both, ignore `stock`, also when it is 0.

## Variants

`has_variants: true` means the buyer must choose first on the product page.

- `price` is the price of the cheapest variant and `price_max` the most expensive. If they differ, write "from Rp …".
- `stock` is the total of all its variants.
- `GET /products/{slug}` gives `options` and `variants[]`. Each variant has its own `price`, `stock` and `sold_out`. The sale schedule is only in the product's `availability`, so check both.
- Send `variant_id` in the cart. Without it, the draft answers `409 unavailable`.

## Crossed-out price

`price` is what is paid now. `compare_at_price` is the price before the discount, and `0` when there is no discount.

## Items sold per kg, litre or metre

Since version `2026-10-20`. `unit` names the unit, and `price` is the price per that unit. **`qty` and `stock` use its small unit**: grams, millilitres or centimetres.

| The buyer chooses                 | Send        | Price       |
| --------------------------------- | ----------- | ----------- |
| 1.25 kg of tomatoes, Rp 12,500/kg | `qty: 1250` | 15625       |
| 2 breads (`pcs`)                  | `qty: 2`    | 2 × `price` |

- `qty` must be at least `qty_min` and a multiple of `qty_step`. Anything else answers `422 qty_step`.
- At most 99 sale units for one product or variant. More than 99 `pcs` answers `400 bad_request`.
- Show `1250` as "1.25 kg", not as a count.
- Earlier versions do not name the unit, so `qty: 1` would mean one gram. Such a cart is refused with `422 unit_needs_update`.

## What is not sold online

Modifiers such as toppings and sugar level are only asked in the Kasir (the till app) and in table orders. The Storefront API does not send them, and the product is sold without them. Need choices in online orders? Make them variants.

Next: [Shipping](/pos/storefront/shipping).
