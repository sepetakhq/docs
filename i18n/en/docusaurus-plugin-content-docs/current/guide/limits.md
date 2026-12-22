---
title: Limits
description: All Storefront API limits in numbers, and how to call from a server without running out.
sidebar_position: 10
---

# Limits

Reading the catalogue, the config and an order by its token has no limit. Everything else is counted per IP address: the full IPv4 address, or the first 64 bits of an IPv6 address. Hourly limits start again at the top of the hour, and daily limits at 07:00 WIB.

| Call                                                                             | Limit                                                                                                                                             |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /checkout/draft`                                                           | 120 per hour in each shop                                                                                                                         |
| Wrong voucher codes                                                              | 30 per hour in each shop. After that the draft still works and `voucher.reason` is `too_many_attempts`                                            |
| `POST /checkout/otp/send`, `POST /orders/lookup/otp/send`                        | 60 per hour across all shops, and 10 per day to one contact. In each shop, 250 per day for checkout and 100 per day for order lookup              |
| `POST /shipping/destinations`                                                    | 600 per hour                                                                                                                                      |
| `POST /shipping/destinations/resolve`                                            | 20 per hour                                                                                                                                       |
| `POST /shipping/rates`                                                           | 600 per hour. A new destination or weight: 60 per hour, and in each shop 30 per day or one tenth of its plan's monthly quota, whichever is larger |
| `GET /map/place`                                                                 | 30 per minute                                                                                                                                     |
| `POST /orders/track/{token}/payment`, `POST /orders/track/{token}/payment/claim` | 150 per hour each, and 5 per hour for each order                                                                                                  |

Over a limit, the answer is `429 rate_limited` with `Retry-After` in seconds. Wait that long. Only `/shipping/rates` answers `503 rates_unavailable`.

One cart has at most 200 different lines, one product page at most 60, and one request is at most 1 MB.

## Codes for buyers

One code is valid for five minutes and can be tried five times. One contact gets at most five codes per hour and ten per day. Sending again must wait 60 seconds, then 5 minutes, then 30 minutes. Take the countdown from `Retry-After`.

## Shipping rates

Automatic shipping cost uses a monthly quota of the shop, set by its plan, and more can be added. The same destination, weight and courier within the last six hours does not use the quota again. Is the quota used up? The answer is `409 rate_checks_exhausted`: show `message`, and do not retry.

## If your server makes the calls

All buyers then count as one address. Split the work:

- **Your server:** the catalogue and config, and cache the results.
- **The buyer's browser:** shipping cost, checkout and codes, from an attached domain. Each buyer gets their own allowance.

We do not read a buyer address that you send in a header.

## Links for buyers

Links in emails always go to the shop's **primary domain**:

| From                                    | Opens                     |
| --------------------------------------- | ------------------------- |
| The confirmation email, and `track_url` | `/track/{token}`          |
| Status change emails                    | `/lacak`                  |
| A buyer coming back from a payment page | `/lacak`, without a token |

To keep buyers on your site, make your domain the primary one and provide both pages. `/track/{token}` uses `GET /orders/track/{token}`. `/lacak` uses the `track_token` you kept in the browser, or an order lookup with a code.

A change of the shop's plan takes effect in the API within one minute.
