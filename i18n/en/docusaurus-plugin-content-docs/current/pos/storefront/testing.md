---
title: Testing
description: Try your site on your own shop, without sending orders to someone else's shop.
sidebar_position: 8
---

# Testing

There is no separate test mode. An order you create is a real order in that shop.

- **Reading the catalogue:** you may use our sample shop, `https://bakery.sepetak.com/api/v1`.
- **Checkout:** use your own shop. [Sign up for free](https://sepetak.com/daftar), turn on the online shop, add a few products, then change the address.

Our sample shop only uses flat shipping cost and payment through WhatsApp, so you do need to try automatic shipping cost and other payment methods on your own shop.

## Paying without real money

Turn on manual transfer in your shop. Create an order, tap "I have paid" on your site, then confirm it yourself in the backoffice. QRIS and virtual accounts can only be tried with real money; use a cheap item.

## What to try

| Do this                                           | Check on your site                               |
| ------------------------------------------------- | ------------------------------------------------ |
| Order an item with variants                       | The buyer must choose first                      |
| Open a pre-order product with stock 0             | It can still be bought                           |
| Open a product marked as sold out                 | The buy button is off, and the reason is written |
| Buy 1.25 kg                                       | The `qty` sent is 1250                           |
| Enter a wrong code                                | The buyer can try again or ask for a new code    |
| Leave a draft for more than 30 minutes            | The draft is created again, the cart is not lost |
| Press the order button twice                      | There is one order                               |
| Close the page after ordering, then open `/lacak` | The order can still be seen                      |
| Turn on the shop's holiday                        | `message` is shown, the catalogue stays open     |
