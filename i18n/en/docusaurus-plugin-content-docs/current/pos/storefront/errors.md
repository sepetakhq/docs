---
title: Errors
description: All Storefront API error codes and what to do for each one.
sidebar_position: 9
---

# Errors

The shape is always the same. Your program checks the status and `code`, not `message`.

```json
{
  "error": {
    "code": "unsupported_api_version",
    "message": "Versi aplikasi ini sudah tidak didukung. Muat ulang halaman ya.",
    "details": {
      "requested": "2030-01-01",
      "supported": ["2026-09-05", "2026-09-09", "2026-10-20"],
      "latest": "2026-10-20"
    }
  }
}
```

`message` is written for buyers and is safe to show. The only one in English is `413`, when the body is over 1 MB.

`unavailable` has two meanings: `409` is about stock, `503` is about an outage. Check the status too.

## Checkout and orders

| Status and code                          | When                     | What to do                                                                                                           |
| ---------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `400 bad_request`                        | Any `POST`               | The body is incomplete or wrong. Show `message` near the form.                                                       |
| `400 bad_request`                        | Verifying a code         | The code is wrong, expired, or was tried too often. The answer is the same for all three: show it as refused.        |
| `400 otp_required`                       | Verify                   | A code is needed. Call `/checkout/otp/send` first.                                                                   |
| `409 draft_expired`                      | Send code, verify        | The draft is more than 30 minutes old. Create it again.                                                              |
| `409 draft_consumed`, `409 order_exists` | Send code, verify        | The order already exists. Do not send it again.                                                                      |
| `409 insufficient_stock`                 | Draft                    | There are not enough ingredients to make that many of this product. Show `message`; it says how many are left.       |
| `409 unavailable`                        | Draft, verify            | The stock changed. Take the buyer back to the cart.                                                                  |
| `422 qty_step`                           | Draft                    | The quantity is below `qty_min`, not a multiple of `qty_step`, or more than 99 kg, litres or metres. Show `message`. |
| `422 unit_needs_update`                  | Draft                    | The site uses a version before `2026-10-20` for an item sold per kg. Use `2026-10-20`.                               |
| `409 voucher_limit`                      | Send code, verify        | The voucher is used up, for everyone or for this buyer. Create the draft again without the voucher.                  |
| `409 store_closed`                       | Draft, send code, verify | The shop is on holiday. Show `message`; it names the reopening day if there is one.                                  |
| `409 conflict` with `Retry-After`        | Verify                   | The same `Idempotency-Key` is still being processed. Repeat after that time.                                         |
| `422 unprocessable`                      | Verify                   | That `Idempotency-Key` was already used for a different body. Use a new one.                                         |
| `429 rate_limited` with `Retry-After`    | Draft, send code         | Too often. Take the countdown from `Retry-After` ([Limits](/pos/storefront/limits)).                                 |
| `503 unavailable`                        | Send code                | The code could not be sent. Offer to try again.                                                                      |

## Shipping

| Status and code                            | When                                              | What to do                                                                                    |
| ------------------------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `404 not_found`                            | Any `/shipping/*`                                 | The shop uses flat shipping cost. Send `courier_code` ([Shipping](/pos/storefront/shipping)). |
| `409 destination_unserved`                 | Confirming a place                                | No courier goes there. Offer `details.alternatives`.                                          |
| `409 location_needed`                      | Calculating the shipping cost                     | The shop only uses GoSend/Grab. Ask for the buyer's map point, then send `destination_point`. |
| `409 no_routes`                            | Confirming a place, calculating the shipping cost | There is no courier for that destination. Show `message`.                                     |
| `409 shipping_unavailable`                 | Calculating the shipping cost                     | The shipping cost for this cart cannot be calculated. Show `message`, do not retry.           |
| `409 rate_checks_exhausted`                | Calculating the shipping cost                     | The shop's monthly quota is used up. Show `message`, do not retry.                            |
| `409 quote_expired`                        | Draft                                             | The shipping cost is more than six hours old, or the cart weight changed. Calculate it again. |
| `503 rates_unavailable`, `503 unavailable` | Confirming a place, calculating the shipping cost | A short outage, or too often ([Limits](/pos/storefront/limits)). Offer to try again.          |

## Payment

| Status and code                                                                  | When              | What to do                                                                    |
| -------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------- |
| `409 payment_already_made`, `409 order_not_payable`, `409 payment_window_closed` | Opening a payment | The order has already changed. Get `/orders/track/{token}` again.             |
| `409 payment_in_progress`                                                        | Opening a payment | It is still being prepared. Wait, then get it again.                          |
| `409 method_unavailable`, `409 payment_window_closing`                           | Opening a payment | It cannot be opened again. Show `message`; the buyer contacts the shop.       |
| `422 unprocessable`                                                              | Opening a payment | The total is outside the limits of that payment method. Show `message`.       |
| `422 payment_refused`                                                            | Opening a payment | Refused by the payment provider. Show `message`, do not retry.                |
| `503 unavailable`                                                                | Opening a payment | The payment provider has an outage. Offer to try again.                       |
| `409 conflict`                                                                   | "I have paid"     | Not a manual transfer, or no longer waiting for payment. Get the order again. |

## Access and other errors

| Status and code               | What to do                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------- |
| `403 forbidden`               | Your domain is attached to another shop ([Access](/pos/storefront/access)).       |
| `403 plan_limit`              | This shop's API access is limited. The shop owner contacts us.                    |
| `400 unsupported_api_version` | That version date does not exist. `details.supported` lists the ones you can use. |
| `404 not_found`               | That shop, product, page or order does not exist.                                 |
| `404 storefront_off`          | This shop has not opened its online shop. Show `message`.                         |
| `413 error`                   | The body is over 1 MB. `message` is in English.                                   |
| `429 rate_limited`            | Too often. Wait `Retry-After` seconds ([Limits](/pos/storefront/limits)).         |
| `500 internal`                | Our error. Show `message`, retry later.                                           |
| `503 unavailable`             | The shop is paused, or there is an outage.                                        |
