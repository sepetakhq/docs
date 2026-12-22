---
title: Shipping
description: Flat shipping cost, automatic shipping cost by address, and the map point for GoSend and GrabExpress.
sidebar_position: 5
---

# Shipping

Read `commerce.shipping` from `GET /storefront/config` first.

| `mode` | Meaning                                          | What to send to checkout                         |
| ------ | ------------------------------------------------ | ------------------------------------------------ |
| `flat` | The shop sets the shipping cost itself           | `courier_code`, from `commerce.couriers`         |
| `live` | The shipping cost is calculated from the address | `shipping_quote_id`, from `POST /shipping/rates` |

In `flat` mode, do not call the `/shipping/*` endpoints; they answer `404`.

Couriers we know carry a `logo_url`. Show the logo when there is one, and the name when there is not.

## Automatic shipping cost

1. **Search for a place.** `POST /shipping/destinations` with `q`, at least 3 letters. The buyer picks from `results`.
2. **Confirm it.** `POST /shipping/destinations/resolve` with the `ref` of that choice. Keep `destination.ref` from the answer. Not served? The answer is `409 destination_unserved`, and `details.alternatives` holds other places you can offer.
3. **Calculate.** `POST /shipping/rates` with `destination_ref` and the cart items.

```json
{
  "destination_ref": "…",
  "items": [{"product_id": "…", "variant_id": "…", "qty": 2}]
}
```

A product with variants must carry a `variant_id`. Without it, the line is not counted, and the shipping cost is too low.

Show `options`. Each option has `courier_name`, `cost`, `etd`, and a `quote_id` for checkout.

`group` (since version `2026-10-20`) helps the buyer choose the kind of delivery first, then the courier: `instant`, `same_day`, `next_day`, `regular` or `cargo`.

**Calculate only when the destination or the cart changes**, not every time the page is drawn. Each new calculation uses the shop's [shipping rate quota](/pos/storefront/limits#shipping-rates). One `quote_id` is valid for six hours.

## GoSend and GrabExpress

Both calculate from a map point, not a place name. If `commerce.shipping.instant` is `true` (since version `2026-10-20`), ask for the point:

1. Show a map, or a "Use my location" button. `GET /map/place?ref=…` gives the centre of the chosen place (`ref` from `destination.ref`). Open the map there, then ask the buyer to move the pin. Does it answer `404`? Just open the map at the buyer's city.
2. Send the point in `/shipping/rates`, together with `destination_ref`:

```json
{
  "destination_ref": "…",
  "destination_point": {"lat": -6.2607, "lng": 106.8137},
  "items": [{"product_id": "…", "variant_id": "…", "qty": 2}]
}
```

- Without a point, other couriers still appear and GoSend/Grab is not shown.
- Does the shop use only GoSend/Grab? Without a point the answer is `409 location_needed`. Ask for the location, then calculate again.
- The point is stored in the `quote_id`, so you do not need to send it again at checkout.
- A point outside Indonesia is refused with `400 bad_request`.

Next: [Checkout](/pos/storefront/checkout).
