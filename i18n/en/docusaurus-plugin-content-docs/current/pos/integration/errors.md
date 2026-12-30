---
title: Errors
description: All Integration API error codes, what to do, and when you may retry.
sidebar_position: 50
---

# Errors

The shape is always the same. Your program checks the status and `code`. `message` is for people to read and can change.

```json
{
  "error": {
    "code": "bad_request",
    "message": "Permintaan tidak sesuai dokumentasi API.",
    "details": {"reason": "unknown query parameter \"sku\""}
  }
}
```

`details.reason` gives the cause in English, for developers.

| Status and code        | Meaning                                                                                         | What to do                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `400 bad_request`      | A parameter is wrong, missing or unknown. A typo is also refused, not ignored.                  | Read `details.reason`, fix your code.                                                   |
| `400 invalid_cursor`   | The cursor is broken, or belongs to another shop or list.                                       | Start again without a cursor.                                                           |
| `401 invalid_key`      | The key is missing, wrong, expired or revoked.                                                  | Stop and ask the shop owner for a new key.                                              |
| `401 wrong_key_type`   | An AI assistant key (`spk_`).                                                                   | Use an API key (`sak_`).                                                                |
| `403 browser_refused`  | The request carries an `Origin` header, the sign of a web page.                                 | Call from a server.                                                                     |
| `403 plan_required`    | The shop's plan does not include the API yet.                                                   | Stop and tell the shop owner. The key and cursor stay valid after the plan is upgraded. |
| `403 shop_suspended`   | The shop is deactivated at the moment.                                                          | Stop, try again tomorrow.                                                               |
| `403 right_required`   | The key does not have that right. `details.right` says which one.                               | The shop owner adds it to the same key.                                                 |
| `404 shop_not_found`   | The shop is not in this key.                                                                    | Get the ID from `GET /key`.                                                             |
| `404 not_found`        | There is no data with that ID in this shop, or the address is wrong (`reason` `route_unknown`). | Check the ID and the address.                                                           |
| `404 outlet_not_found` | That outlet does not belong to this shop, or has been turned off.                               | Get the ID from `GET /shops/{shop}/outlets`.                                            |
| `429 rate_limited`     | Too often. `details.scope` says which limit ([Limits](/pos/integration/limits)).                | Wait `Retry-After` seconds, then retry.                                                 |
| `500 internal`         | A fault on our side.                                                                            | Retry with a pause.                                                                     |
| `503 unavailable`      | The server is busy, or the request took more than 20 seconds.                                   | Retry with a pause.                                                                     |

## When changing data

| Status and code            | Meaning                                              | What to do                         |
| -------------------------- | ---------------------------------------------------- | ---------------------------------- |
| `413 too_large`            | The request body is over 1 MB.                       | Split it into several requests.    |
| `415 unsupported_encoding` | The request body is compressed (`Content-Encoding`). | Send it again without compression. |

### Refused lines

| Status and code     | Meaning                                  | What to do                                               |
| ------------------- | ---------------------------------------- | -------------------------------------------------------- |
| `400 invalid_lines` | Some lines are wrong. Nothing was saved. | Fix the lines in `details.lines`, send everything again. |

Each line in `details.lines` has an `index` (from 0) and a `code`:

| `code`                              | Meaning                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `bad_item`                          | Fill `sku` or `product_id`, not both                                                                                     |
| `unknown_item`                      | Not in this shop. `archived` `true`: the code is on an archived product                                                  |
| `sku_ambiguous`                     | Two items use that code. Use the ID                                                                                      |
| `variant_required`                  | The product has variants. Say which one                                                                                  |
| `duplicate_item`                    | The item is already on another line                                                                                      |
| `bad_price`, `bad_cost`, `bad_note` | The number cannot be used                                                                                                |
| `nothing_to_set`                    | A price line without `price` and `cost`                                                                                  |
| `recipe_cost`                       | Its cost follows the ingredients in its recipe                                                                           |
| `ingredient`                        | An ingredient has a cost, but is not sold: no selling price, and it cannot be marked as sold out                         |
| `whole_product_only`                | A single variant cannot be marked as sold out. Set its stock to 0                                                        |
| `no_recipe`                         | Production: the product has no recipe yet                                                                                |
| `daily_stock`                       | Production: the shop records daily stock in its morning list                                                             |
| `missing_line`                      | Receiving a transfer: a line was not mentioned. `line_id` says which one                                                 |
| `not_counted`                       | The stock of this product is not counted                                                                                 |
| `bad_quantity`                      | `reason` gives the cause: `wrong_sign`, `zero`, `too_many_decimals`, `too_large`, `below_minimum` or `not_a_step`        |
| `quantity_too_large`                | More than 99 of one item in one order. Split the order. A `paid` order may have more                                     |
| `modifiers_invalid`                 | The modifiers are wrong. `reason`: `required` (not chosen yet), `too_many` or `unknown`. `group_name` names the question |
| `bad_modifier_quantity`             | For now, one modifier can be added only once per item                                                                    |

### Stock, transfers and production

| Status and code                | Meaning                                                                                                           | What to do                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `400 idempotency_key_required` | The `Idempotency-Key` header is missing.                                                                          | Fill it with your document number.                                    |
| `422 idempotency_key_reused`   | That number was already used for a different body.                                                                | Use a new number for a new change.                                    |
| `409 insufficient_stock`       | The sending outlet does not have enough items for this transfer. `details.lines` gives the lines and `available`. | Lower the quantity, or correct the stock.                             |
| `409 transfer_moved`           | The transfer is no longer at that step, or was already received with other quantities.                            | Read the transfer, then decide again.                                 |
| `409 production_old`           | Production can only be cancelled on the same day.                                                                 | Correct it with a stock count.                                        |
| `409 production_used`          | Part of the result was already sold, used or sent. `details.items` names it.                                      | Correct it with a stock count.                                        |
| `409 cursor_not_ready`         | `movements_cursor` is still in its first read.                                                                    | Read until `has_more` is `false`, wait a few seconds, read once more. |

### Products

| Status and code         | Meaning                                                                                                                                                                       | What to do                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `409 sku_taken`         | The SKU is already used. `details.product_id` names the product.                                                                                                              | After an attempt whose answer was lost: it is your product. Otherwise, change the SKU. |
| `409 confirm_needed`    | Something looks like a typing mistake: a price, the total of a `paid` order, or a promotion that makes items free. Nothing was saved yet. `message` and `details` explain it. | Show it to a person. If it is correct, send it again with `"confirm": true`.           |
| `409 plan_limit`        | The capacity of the shop's plan is full. `details` holds `quota`, `used` and `max`.                                                                                           | Archive products, or the shop owner upgrades the plan.                                 |
| `409 conflict`          | Someone changed it at the same moment.                                                                                                                                        | Read it again, then retry.                                                             |
| `409 unit_locked`       | The unit cannot be changed while there is stock, a recipe, an open order, or an unfinished transfer or purchase order.                                                        | Leave the unit as it is.                                                               |
| `409 recipes_off`       | The shop has not turned on **Resep & bahan baku** (Recipes & ingredients).                                                                                                    | The shop owner turns it on. Do not send `ingredient`.                                  |
| `409 ingredient_in_use` | This product or variant is an ingredient of a recipe. `details.products` names the finished products.                                                                         | Change the recipe first.                                                               |
| `400 recipe_invalid`    | The recipe is wrong, or blocks this change. When you send a recipe, `details` gives `field`, `code` and `line` (from 0).                                                      | Fix the recipe.                                                                        |
| `400 image_url_refused` | The photo at `url` could not be fetched. `details.reason` gives the cause.                                                                                                    | Use the direct address of the file, not a sharing page.                                |
| `400 invalid_field`     | That field cannot be set for this product. `details.field` names it, `details.code` gives the cause.                                                                          | Leave out that field.                                                                  |

### Variants, categories and recipes

| Status and code                 | Meaning                                                                                                           | What to do                                                    |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `409 no_variants`               | The product has no variants.                                                                                      | Add the first one in the backoffice, or create a new product. |
| `409 variant_exists`            | A variant with those options already exists, with another SKU. `details.variant_id` names it.                     | Use that variant.                                             |
| `409 variant_has_stock`         | An outlet still has stock of it, above or below 0. `details.outlets` names them.                                  | Set it to 0 at each outlet first.                             |
| `409 variant_in_orders`         | There are open orders with this variant. `details.order_ids` names them.                                          | Wait until they are done, or cancel them.                     |
| `409 variant_in_transfer`       | There are transfers that have not been received. `details.transfer_ids` names them.                               | Receive or cancel the transfers.                              |
| `409 variant_in_purchase_order` | It is on a purchase order that is not received or cancelled. `details.purchase_order_ids` names them, at most 20. | Receive or cancel the purchase orders.                        |
| `409 last_variant`              | This is the last variant.                                                                                         | Archive the product.                                          |
| `409 category_exists`           | Another category already uses that name. `details.key` names it.                                                  | Use that category, or another name.                           |
| `409 category_in_use`           | There is a promotion for this category, possibly archived. `details.promotions` names it.                         | Change the category in the promotion first.                   |
| `409 stock_held`                | `at_sale` cannot be turned on while the product has stock.                                                        | Set its stock to 0 first.                                     |

### Changing orders

| Status and code       | Meaning                                                                                            | What to do                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `409 status_conflict` | Not possible from the current status. `details.status` names it.                                   | Read the order, then decide again.                                                                                    |
| `409 order_changed`   | Someone else changed the order at the same moment.                                                 | Read it again, then decide again.                                                                                     |
| `422 awb_required`    | This order is shipped, so it needs a tracking number.                                              | Fill `awb`.                                                                                                           |
| `400 invalid_awb`     | The tracking number does not have the right format.                                                | Show `message` to the person who typed it.                                                                            |
| `422 awb_not_used`    | The buyer collects it themselves.                                                                  | Leave out `awb`.                                                                                                      |
| `409 pay_at_kasir`    | A Kasir (till app) order that is not paid yet.                                                     | The cashier takes the money, or use `pay` for an order created by the API.                                            |
| `409 order_paid`      | Already paid at the shop or through Sepetak, possibly while you were calling.                      | The shop owner handles it in the backoffice. If the payment was recorded through the API, you can cancel it yourself. |
| `409 deposit_paid`    | The deposit has come in, possibly while you were cancelling. The order stays open.                 | The shop cancels it in the backoffice.                                                                                |
| `409 payment_open`    | The buyer still has a QR or virtual account open that can be paid.                                 | Try again after it expires, or the shop handles it in the backoffice.                                                 |
| `409 payment_claimed` | The buyer says they have made the transfer.                                                        | Someone at the shop checks the bank account first.                                                                    |
| `409 void_required`   | A table order.                                                                                     | It is cancelled in the Kasir.                                                                                         |
| `409 has_bills`       | Its items are on a table bill that is being paid or already paid.                                  | It is cancelled in the Kasir.                                                                                         |
| `409 month_closed`    | The order was paid last month, and its tax may already be reported.                                | Record the refund in your own system.                                                                                 |
| `409 amount_mismatch` | The money that came in is not the amount of this order. `details.expected` gives the right amount. | Do not force it. Ask a person to check the bank statement.                                                            |
| `409 not_a_transfer`  | The buyer did not choose a transfer that the shop checks.                                          | Leave it. Other payments are confirmed automatically.                                                                 |
| `409 no_pay_link`     | This order was not created with a pay link.                                                        | The buyer pays at the Kasir.                                                                                          |

### Creating orders

| Status and code            | Meaning                                                                                                                   | What to do                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `409 price_changed`        | The total is not `expected_total`. `details.total` gives the right one.                                                   | Ask the buyer again, then send it with the new total. For `paid`: fix the lines, discount or tax. |
| `409 items_unavailable`    | Some items cannot be sold now. `details.lines` gives the lines, `code` and `available`.                                   | Offer something else, calculate again.                                                            |
| `409 external_id_used`     | That number was already used for a different body. `details.order_id` or `details.reservation_id` names it.               | Use a new number.                                                                                 |
| `409 store_closed`         | The shop is on holiday, or is on holiday on the day of the reservation. `details.closed_until` says until when, if known. | Tell the buyer.                                                                                   |
| `409 orders_paused`        | The outlet's Kasir computer is off or has no internet.                                                                    | Send the same request later.                                                                      |
| `409 kasir_off`            | The Kasir is turned off.                                                                                                  | The shop owner turns it on.                                                                       |
| `409 kitchen_off`          | **Layar Pesanan** (Orders screen) is turned off.                                                                          | The shop owner turns it on.                                                                       |
| `409 pickup_off`           | **Ambil nanti** (Pickup orders) is turned off, in **Fitur toko** (Shop features) or at that outlet.                       | The shop owner turns it on.                                                                       |
| `409 pay_link_off`         | **Link bayar** (Pay link) is turned off.                                                                                  | The shop owner turns it on, or use `at_pickup`.                                                   |
| `409 no_online_method`     | The shop has no online payment yet.                                                                                       | Use `at_pickup`.                                                                                  |
| `422 customer_required`    | The name is empty, or the phone is empty for `at_pickup` and for a `paid` order that still has to be collected.           | Complete `customer`.                                                                              |
| `422 invalid_email`        | The email is not valid.                                                                                                   | Fix it, or leave it out.                                                                          |
| `422 nothing_to_pay`       | The total is 0.                                                                                                           | Create it in the Kasir.                                                                           |
| `422 amount_out_of_range`  | There is no online method for this total. `details.min` gives the lower limit.                                            | Use `at_pickup`.                                                                                  |
| `422 deposit_invalid`      | The deposit must be below the total.                                                                                      | Lower `deposit`.                                                                                  |
| `422 deposit_out_of_range` | The deposit or the rest is too small for an online method.                                                                | Adjust it to `details.min`.                                                                       |
| `409 too_many_open_orders` | There are already 200 unpaid orders created by the API. Waiting does not help.                                            | Cancel the ones that will not go ahead.                                                           |
| `409 pay_link_unavailable` | Pay links have a problem on our side. Retrying does not help.                                                             | [Contact us](/pos/integration/help), or use `at_pickup`.                                          |
| `409 voucher_refused`      | `voucher_code` is not valid for this order. `details.reason` gives the cause.                                             | Tell the buyer, then send it without the code.                                                    |
| `400 unknown_app`          | That app is not in the shop. `details.apps` lists the ones that are.                                                      | Use an existing ID, or the shop owner adds it.                                                    |
| `409 kitchen_unreachable`  | The outlet uses **Komputer kasir** (Till computer), which cannot show this order in the kitchen.                          | Tell the kitchen, then send it with `"collected": true`.                                          |

### Tables and reservations

| Status and code        | Meaning                                                                                 | What to do                                             |
| ---------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `404 table_not_found`  | The table does not exist, is turned off, or is at another outlet.                       | Get the ID from `GET /shops/{shop}/tables`.            |
| `409 table_taken`      | That table is already reserved at that time. `details` gives `starts_at` and `ends_at`. | Choose another table or time, or leave out `table_id`. |
| `409 tables_off`       | Tables are turned off, in the shop or at that outlet.                                   | The shop owner turns them on.                          |
| `409 reservations_off` | Reservations are turned off, in the shop or at that outlet.                             | The shop owner turns them on.                          |

### Promotions and points

| Status and code           | Meaning                                                                                                       | What to do                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `409 code_taken`          | Another promotion uses that code. `details.promotion_id` names it, `details.archived` says if it is archived. | Use another code.             |
| `409 too_many_promotions` | There are already 200 promotions and vouchers that are not archived.                                          | Archive the finished ones.    |
| `409 loyalty_off`         | The shop has not turned on points.                                                                            | The shop owner turns them on. |
| `409 points_short`        | The customer has fewer points. `details.points` gives the number.                                             | Lower the number.             |

### Expenses

| Status and code          | Meaning                                                                        | What to do                                      |
| ------------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------- |
| `409 expense_locked`     | Created by incoming stock or the cash drawer. `details.source` says which one. | Change it in the backoffice.                    |
| `409 expense_payroll`    | This expense is a salary that was already paid.                                | Change it through the salary in the backoffice. |
| `409 expense_deleted`    | The expense was already deleted.                                               | Restore it first.                               |
| `409 expense_overpaid`   | More than what is still owed. `details.remaining` gives that amount.           | Send at most what remains.                      |
| `409 expense_below_paid` | `amount` is below what was already paid. `details.paid` gives that amount.     | Cancel the payment record first.                |

### Reports and staff

| Status and code        | Meaning                                                             | What to do                            |
| ---------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| `400 report_too_large` | There are more rows than `details.max`. It is not cut off silently. | Use fewer days, or choose one outlet. |
| `409 attendance_off`   | Attendance is turned off. This is not an empty list.                | Keep your copy.                       |
| `409 commission_off`   | Commission is turned off. This is not an empty report.              | Keep your copy.                       |

## Retrying

Retry only for `429`, `5xx` and a dropped connection. Other 4xx errors will give the same answer again.

1. Is there a `Retry-After`? Wait that long.
2. If not, wait 2, 4, 8, 16, then 32 seconds.
3. Still failing? Stop and let the next scheduled run try. Your cursor has not moved, so no data is lost.

Retrying is always safe if the body is exactly the same: stock, transfers, production, expenses, promotions and points are protected by `Idempotency-Key`, new orders and reservations by `external_id`, new products and variants by `sku`. The rest changes nothing the second time.

`sync.py` and `sync.php` in [Copy sales](/pos/integration/sales) already do this.

An answer that is not JSON means the request has not reached the API, for example because it was stopped in the network. Treat it like `503`, and [contact us](/pos/integration/help) if it keeps happening.

Every answer carries `X-Request-Id`. Keep it in your logs.
