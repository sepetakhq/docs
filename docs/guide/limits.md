---
title: Limits and buyer links
description: Every limit of the storefront API in numbers, idempotent verify, and where buyer emails point.
sidebar_position: 6
---

# Limits and buyer links

## Codes

A code lives five minutes and allows five tries. A contact gets five codes an hour and ten a day. Resends wait 60 seconds, then 5 minutes, then 30 minutes. A refused send answers `429 rate_limited` with `Retry-After` in seconds, so drive the resend countdown from that header.

## Rate checks

Live shipping rates spend a monthly per-shop quota of rate checks. The shop's plan sets it, and packs top it up. A quote for the same destination, cart weight and couriers from the last six hours is served again for free; a new weight spends a new check. When the quota runs out, `/shipping/rates` answers `409 rate_checks_exhausted`: show `message` and do not retry. Fetch rates when the destination or the cart changes, not on every render.

## Limits per address

We count by IP address: the full IPv4 address, or the first 64 bits of an IPv6 address. Hourly limits reset on the hour, daily limits at 07:00 WIB. Reading the catalogue, the config and an order by its token has no limit.

| Call                                                                             | Limit                                                                                                                                  |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /checkout/draft`                                                           | 120 an hour per shop                                                                                                                   |
| Unknown voucher codes                                                            | 30 an hour per shop; after that the draft still works and `voucher.reason` is `too_many_attempts`                                      |
| `POST /checkout/otp/send`, `POST /orders/lookup/otp/send`                        | 60 an hour over all shops, and 10 a day to one contact. Per shop, 250 a day for checkout and 100 a day for lookup                      |
| `POST /shipping/destinations`                                                    | 600 an hour                                                                                                                            |
| `POST /shipping/destinations/resolve`                                            | 20 an hour                                                                                                                             |
| `POST /shipping/rates`                                                           | 600 an hour. New destinations or weights: 60 an hour, and per shop 30 a day or a tenth of the plan's monthly checks, whichever is more |
| `GET /map/place`                                                                 | 30 a minute                                                                                                                            |
| `POST /orders/track/{token}/payment`, `POST /orders/track/{token}/payment/claim` | 150 an hour each, and 5 an hour per order                                                                                              |

A refusal is `429 rate_limited` with `Retry-After` in seconds; wait that long, and do not retry in a loop. `/shipping/rates` is the exception: past its limit it answers `503 rates_unavailable`.

A cart holds at most 200 different lines, a page of products at most 60, and a request body at most 1 MB.

## If your server makes the calls

Every buyer then shares your server's address. Load the catalogue and the config from your server and cache them. Let the buyer's browser call the shipping, checkout and code routes from your attached domain: each buyer gets their own limits. We do not read a buyer's address from a header you send.

## Idempotent verify

Send `Idempotency-Key` on `POST /checkout/otp/verify`, the call that places the order. No other route reads it. A retry with the same key and body returns the first answer with `Idempotent-Replay: true`. The same key with a different body answers `422`; a key still in progress answers `409 conflict` with `Retry-After`.

## Buyer links

Buyer links point at the shop's **primary domain**:

- The confirmation email and `track_url` open `/track/{token}`.
- Status emails open `/lacak`.
- A buyer coming back from a payment page lands on `/lacak`, with no token.

To keep buyers on your site, make your domain primary and serve both paths: `/track/{token}` from `GET /orders/track/{token}`, and `/lacak` from the `track_token` you kept in the browser, or from `/orders/lookup/otp/send` and `/verify`.

A plan change reaches the API within a minute.
