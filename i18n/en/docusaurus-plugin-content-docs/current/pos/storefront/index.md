---
title: Storefront API
description: Build your own shopping site on a Sepetak shop, from the catalogue to checkout. No key, on every plan.
slug: /pos/storefront
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Storefront API

Build your own shopping site on a Sepetak shop. Your site uses the same API as our online store templates, with the same products and stock as the till.

- **Address:** `https://<shop>.sepetak.com/api/v1`, or another domain of that shop
- **Key:** none. The shop is known by its address
- **Plan:** all. A web page needs a [domain connected to the shop](/pos/storefront/access)
- **Specification:** [`openapi.json`](https://sepetak.com/openapi.json) (OpenAPI 3.1)

## Start

1. [Access](/pos/storefront/access): who may call, and connecting a domain
2. [Quickstart](/pos/storefront/quickstart): one `fetch`
3. Build the pages, in the order below

## Using AI? Copy this prompt

<CopyPrompt text="Read https://docs.sepetak.com/en/llms.txt first, follow its Storefront API rules exactly, and open the pages you need from it. Then build a storefront for my Sepetak shop at https://<shop>.sepetak.com/api/v1: product list, product page, cart, checkout and order tracking. Ask me for the shop address. No API key is needed. Do not place test orders on a shop I have not named." />

## From catalogue to paid

<div className="cards small">
<div className="pick">

### [Products](/pos/storefront/products)

The buy button, variants and goods by the kg.

</div>
<div className="pick">

### [Shipping](/pos/storefront/shipping)

Fixed and automatic rates, and the GoSend/Grab map.

</div>
<div className="pick">

### [Checkout](/pos/storefront/checkout)

From cart to order.

</div>
<div className="pick">

### [Payments](/pos/storefront/payments)

What to show for each way to pay.

</div>
</div>

Before buyers use it: [Testing](/pos/storefront/testing), [Errors](/pos/storefront/errors) and [Limits](/pos/storefront/limits).
