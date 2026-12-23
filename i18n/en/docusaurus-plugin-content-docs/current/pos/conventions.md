---
title: Conventions
description: Money, quantities, time, retries, plan errors, versions and terms, compared for all three APIs.
sidebar_position: 3
---

# Conventions

What is the same and what is different in the [Integration API](/pos/integration), the [Storefront API](/pos/storefront) and [MCP](/pos/ai).

## Quantities

**This is the most common mistake.** An example for 1.25 kg of tomatoes:

| API             | Written | Meaning                                                                                          |
| --------------- | ------- | ------------------------------------------------------------------------------------------------ |
| Integration API | `1.25`  | The product's sale unit, decimals allowed                                                        |
| MCP             | `1.25`  | The product's sale unit, decimals allowed                                                        |
| Storefront      | `1250`  | Its small unit, a whole number: grams for `kg`, millilitres for `liter`, centimetres for `meter` |

`unit` names the sale unit: `pcs`, `kg`, `liter` or `meter`. For `pcs`, all three are the same.

## Money

- Always whole rupiah: `79000` means Rp 79,000. There are no cents.
- A price is always per sale unit, also for items sold per kg.
- `price` in Storefront is what the buyer pays now, after promotions. `price` in the Integration API is the price before promotions.

## Time

- A full time uses ISO 8601 in UTC: `2026-12-20T08:15:30Z`.
- A date alone, such as `sale_date`, uses the outlet's clock: WIB, WITA or WIT.

## Repeating a request

Lost the answer on the way? Send exactly the same body again with the same marker. The work is done only once.

| API             | For                                                        | Marker                                                 |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------ |
| Integration API | Stock, transfers, production, expenses, promotions, points | The `Idempotency-Key` header                           |
| Integration API | New orders and reservations                                | `external_id`                                          |
| Integration API | New products and variants                                  | `sku`                                                  |
| Storefront      | Placing an order                                           | The `Idempotency-Key` header on `/checkout/otp/verify` |
| MCP             | Stock and money                                            | `ref_id`                                               |

In the Integration API, `201` means newly created and `200` means it already existed: the answer is the first result, and `X-Changed` is `false`.

A repeated product answers `409 sku_taken`, and `details.product_id` is the product that was already created.

Retry only for `429`, `5xx`, a dropped connection, and a `409` that carries `Retry-After`. Is there a `Retry-After`? Wait that long. If not, wait 2, 4, 8, 16, then 32 seconds.

## Errors

The shape is the same in the Integration API and Storefront:

```json
{"error": {"code": "not_found", "message": "Produk tidak ditemukan.", "details": {}}}
```

Your program checks the status and `code`. `message` is for people to read and can change.

### About plans

| Code                | In              | Meaning                                                                                                   |
| ------------------- | --------------- | --------------------------------------------------------------------------------------------------------- |
| `403 plan_required` | Integration API | The shop's plan does not include the API. Every plan on the [price page](https://sepetak.com/harga) does. |
| `409 plan_limit`    | Integration API | The plan's capacity is full, for example the number of products.                                          |
| `plan_limit`        | MCP             | The same: the plan's capacity is full.                                                                    |
| `no_api_access`     | MCP             | That shop cannot be opened through an AI assistant.                                                       |
| `403 plan_limit`    | Storefront      | That shop's API access is limited. The shop owner contacts us.                                            |

## Keys

| Key    | For             | Created in                                                | When the owner changes their password            |
| ------ | --------------- | --------------------------------------------------------- | ------------------------------------------------ |
| `sak_` | Integration API | **Pengaturan › Domain & API** (Settings › Domain & API)   | Keeps working, so a nightly sync does not break  |
| `spk_` | MCP             | **Akun › Asisten AI Anda** (Account › Your AI assistants) | Stops, because the assistant acts as that person |
| None   | Storefront      |                                                           |                                                  |

Keep keys on a server, for example as an environment variable. Never in a web page, a phone app, Git or a chat with an AI.

## Versions

| API             | How to choose a version                 | What changes                                                     |
| --------------- | --------------------------------------- | ---------------------------------------------------------------- |
| Integration API | In the address: `/merchant/v1`          | Only additions ([Versions](/pos/integration/versions))           |
| Storefront      | The `X-API-Version` header, with a date | Each date keeps its shape ([Versions](/pos/storefront/versions)) |
| MCP             | None                                    | Tools can be added                                               |

In all three, ignore fields you do not know, and treat new values as "other".

## Terms

| In the backoffice            | In the API   | Meaning                                                                     |
| ---------------------------- | ------------ | --------------------------------------------------------------------------- |
| Toko (Shop)                  | `shop`       | One business. It can have several outlets.                                  |
| Outlet                       | `outlet`     | One location, with its own stock and hours.                                 |
| Varian (Variant)             | `variant`    | A size or colour, with its own price and stock.                             |
| Pilihan tambahan (Modifiers) | `modifier`   | A topping or sugar level. Not in Storefront. In MCP it is called `choices`. |
| Kode (Code)                  | `sku`        | An item code or barcode.                                                    |
| Harga modal (Cost)           | `cost`       | What one item costs the shop.                                               |
| Resi (Tracking number)       | `awb`        | The shipment number from the courier.                                       |
| DP (Deposit)                 | `deposit`    | Money paid in advance. Not counted as a sale yet.                           |
| Link bayar (Pay link)        | `pay_link`   | A bill the buyer pays through a link.                                       |
| Ambil nanti (Pickup order)   | `pickup`     | Ordered first, then collected by the buyer at the shop.                     |
| Aplikasi ojol (Delivery app) | `app`        | GoFood, GrabFood and other apps the shop has added.                         |
| Shift kasir (Cash shift)     | `cash_shift` | One drawer, from when it is opened until it is counted.                     |
