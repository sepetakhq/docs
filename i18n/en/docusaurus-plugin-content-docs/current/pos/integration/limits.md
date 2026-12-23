---
title: Limits
description: Integration API requests per minute by plan, requests at the same time, time and page size.
sidebar_position: 51
---

# Limits

## Requests per minute

Counted per shop, all its keys together:

| Plan   | Requests per minute |
| ------ | ------------------: |
| Gratis |                  30 |
| Mula   |                 120 |
| Tumbuh |                 240 |
| Skala  |                 600 |

Need more? [Upgrade the plan](https://sepetak.com/harga), the key stays the same. `GET /key` has its own limit, 30 per minute for each key, and gives the shop's limit in `requests_per_minute`.

Every answer says how much of the allowance is left:

| Header                  | Value                                     |
| ----------------------- | ----------------------------------------- |
| `X-RateLimit-Limit`     | The allowance per minute                  |
| `X-RateLimit-Remaining` | What is left in this minute               |
| `X-RateLimit-Reset`     | Seconds until the allowance is full again |
| `Retry-After`           | Seconds to wait, only on `429`            |

Checking one list every minute uses only one request. Copying 10,000 old orders takes 50.

## Other limits

| What                                        |                        Number |
| ------------------------------------------- | ----------------------------: |
| Requests at the same time per owner account |                             2 |
| Time per request                            |                    20 seconds |
| Request size                                |                          1 MB |
| Values inside one request                   |                         5,000 |
| Rows per page, orders                       |              100, at most 200 |
| Rows per page, other lists                  |              100, at most 200 |
| Rows per page, products and stock           |              100, at most 100 |
| Range of one report                         |                      366 days |
| Range of attendance and schedules           |                       31 days |
| Attendance or schedule rows per call        |                        10,000 |
| Rows in the product and corrections reports |                         5,000 |
| Active keys per account                     |                            20 |
| Shops per key                               |                           100 |
| Wrong keys from one IP address              | 300 different ones per minute |

### Stock, prices and products

| What                                             |                Number |
| ------------------------------------------------ | --------------------: |
| Lines per stock or price call                    |                   100 |
| Lines per transfer, production or sold out today |                   100 |
| Rows per page, stock movements                   |      100, at most 500 |
| Age of `counted_at`                              |              24 hours |
| Characters in `Idempotency-Key`                  |                   100 |
| Variants per product                             |                   100 |
| Photo size                                       |                 10 MB |
| Photos from a link                               | 120 per hour per shop |
| Modifier groups per product                      |                     6 |
| Choices per group                                |                    12 |
| Recipe lines, for all variants                   |                    30 |
| Product name                                     |        255 characters |
| Product description                              |     10,000 characters |
| Category name                                    |         60 characters |
| Photo description (`alt`)                        |        300 characters |

### Orders

| What                                      |                  Number |
| ----------------------------------------- | ----------------------: |
| Lines per order                           |                      50 |
| Quantity per item, except `pay_by` `paid` |                      99 |
| Unpaid orders created by the API          |            200 per shop |
| New orders                                | 300 per hour per outlet |
| Age of `paid_at`                          |                  8 days |
| New reservations                          |   300 per hour per shop |
| Wrong voucher codes                       |   500 per hour per shop |
| Emails about a corrected tracking number  |             3 per order |

### Promotions, points and expenses

| What                                          |         Number |
| --------------------------------------------- | -------------: |
| Promotions and vouchers that are not archived |   200 per shop |
| Points per call                               |         10,000 |
| Points history per page                       |             50 |
| Announcement                                  | 120 characters |

### Webhooks

| What                               |             Number |
| ---------------------------------- | -----------------: |
| Addresses per shop                 |                  3 |
| Time to answer                     |         10 seconds |
| IDs per notice                     |                100 |
| Gap between notices to one address | at least 5 seconds |

### Which limit was reached

On `429`, `details.scope` names the limit that was reached:

| `scope` | Limit                                                                                   |
| ------- | --------------------------------------------------------------------------------------- |
| `shop`  | The shop's allowance per minute                                                         |
| `key`   | The `GET /key` allowance, also used by calls that are refused before the shop is opened |
| `busy`  | Too many requests at the same time. Call one by one                                     |
| `ip`    | Too many wrong keys from that address                                                   |

Some calls have their own limit:

| `scope`             | Limit                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `orders_hour`       | 300 new orders per hour at one outlet, including paid ones                                    |
| `reservations_hour` | 300 new reservations per hour per shop. Repeated sends are not counted                        |
| `holiday`           | 120 times per hour per shop, for closing and opening the whole shop                           |
| `image_url`         | Photos from a link: 120 per hour and one at a time for each shop, two at a time for all shops |

`busy` can also come after the photo has been fetched. Send it again with the same body.

## History

The first read starts from `history_from`, according to the history in the shop's plan. After that nothing is held back: changes to old orders are still sent.

Need more than this? [Tell us what you need](/pos/integration/help).
