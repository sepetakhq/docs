---
title: Storefront API
description: Build your own shopping site on top of a Sepetak shop, from the catalogue to checkout. No key, on all plans.
slug: /storefront
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Storefront API

Build your own shopping site on top of a Sepetak shop. Your site uses the same API as our online shop templates, with the same products and stock as the Kasir (the till app).

- **Address:** `https://<shop>.sepetak.com/api/v1`, or another domain of that shop
- **Key:** none. The shop is known from its address
- **Plan:** all. A web page needs [a domain attached to the shop](/guide/access)
- **Reference:** [all endpoints and fields](/api)
- **Spec:** [`openapi.json`](https://sepetak.com/openapi.json) (OpenAPI 3.1)

Copying sales or stock to an ERP or accounting? That is the [Merchant API](/merchant).

## Using AI? Copy this prompt

<CopyPrompt text="Read https://docs.sepetak.com/en/llms.txt first, follow its Storefront API rules exactly, and open the pages you need from it. Then build a storefront for my Sepetak shop at https://<shop>.sepetak.com/api/v1: product list, product page, cart, checkout and order tracking. Ask me for the shop address. No API key is needed. Do not place test orders on a shop I have not named." />

## Reading order

1. [Access](/guide/access): who may call, and attaching a domain
2. [Quickstart](/guide/quickstart): one `fetch`
3. [Products and stock states](/guide/products): when the buy button is on, variants, and items sold per kg
4. [Shipping](/guide/shipping): flat shipping cost, automatic shipping cost, and the GoSend/Grab map
5. [Checkout](/guide/checkout): from cart to order
6. [Payments](/guide/payments): what to show for each payment method
7. [Testing](/guide/testing), [Errors](/guide/errors) and [Limits](/guide/limits), before buyers use it
