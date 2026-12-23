---
title: Quickstart
description: Get a shop's catalogue with one fetch, pinned to one API version.
sidebar_position: 3
---

# Quickstart

```js
const BASE = 'https://bakery.sepetak.com/api/v1'; // our sample shop; replace it with your shop

const res = await fetch(`${BASE}/products?limit=12`, {
  headers: {'X-API-Version': '2026-10-20'},
  credentials: 'omit',
});
if (!res.ok) throw new Error((await res.json()).error.message);

const {products} = await res.json();
for (const p of products) console.log(p.name, p.price);
```

This code runs as it is in Node.js. From a web page, the domain must be [attached to the shop](/pos/storefront/access).

Set `X-API-Version` to the date of the version you use when you write the code. The shape of the answers then does not change. Without that header, you get the first version, `2026-09-05` ([Versions](/pos/storefront/versions)).

## What the shop shows

Call `GET /storefront/config` only once per page: the shop's name and colours, menus, couriers and payment methods. `GET /storefront/home` gives the content of the home page, with its products included.

## Product list

`GET /products` accepts:

| Parameter         | Value                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------- |
| `limit`, `offset` | The default is 24, at most 60                                                           |
| `sort`            | `featured` (default), `priceAsc`, `priceDesc` or `nameAsc`. Anything else answers `400` |
| `cat`, `tag`, `q` | Filter by category, tag or word                                                         |
| `on_sale=1`       | Only products with a discount now                                                       |

The answer does not give the total number of products. A page with fewer items than `limit` is the last one. Sorting by price and `on_sale` only look at the first 500 products.

## Images

Use `image` for `src` and `image_srcset` for `srcset`. Both can be empty when the product has no photo yet: show a placeholder image.

## Promotion countdown

The end time is in `sections[].campaign.ends_at` from `GET /storefront/home`. The clock on the buyer's phone can be wrong: correct it with `server_time` from the same answer. That time is rounded to the minute, so it is enough to detect a phone clock that is far off.

Next: [Products and stock states](/pos/storefront/products).
