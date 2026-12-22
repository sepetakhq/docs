---
title: Testing
description: Test the integration on your own shop with 30 days of the Mula plan, then move to the client's shop.
sidebar_position: 4
---

# Testing

There is no separate test mode. Use your own shop, with your own account.

1. Sign up at [sepetak.com/daftar](https://sepetak.com/daftar).
2. Send an email to [halo@sepetak.com](mailto:halo@sepetak.com) with the name of that shop and the system you will connect. We open the Mula plan for 30 days, free, so that you can use the API.
3. Add a few products, then [create a key](/pos/integration/create-key).

## What to try

An integration usually goes wrong on rare events. Create all of them yourself in the Kasir (the till app):

| Do this                                                                               | Check in your system                                                         |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Make a cash sale                                                                      | The sale comes in once, and its journal balances                             |
| Cancel that sale                                                                      | Its journal is reversed, and its copy is `cancelled`                         |
| Turn off the internet, make a sale, then connect again                                | It comes in on the day of the sale, not the day the data arrived             |
| Create a pay link with a deposit                                                      | It is not counted as a sale yet                                              |
| Run the program twice in a row                                                        | Nothing is doubled                                                           |
| Stop the program halfway, then run it again                                           | It continues with nothing missing                                            |
| Send [an order that is already paid](/pos/integration/outside-orders), then cancel it | It goes in and out of **Laporan** (Reports). The cash drawer does not change |
| Revoke the key                                                                        | The program stops and tells a person                                         |

You cannot make a pretend QRIS payment. For online orders, turn on manual transfer and confirm it yourself.

## Testing an order bot

A program can [mark an order as paid, ready and collected](/pos/integration/edit-order#ready-and-collected). Also do it once by hand, so that you see what the cashier sees:

1. Turn on **Kasir**, **Layar Pesanan** (Orders screen) and **Ambil nanti** (Pickup orders) in **Pengaturan › Fitur toko** (Settings › Shop features).
2. Create an `at_pickup` order from your bot.
3. In **Layar Pesanan**, tap **Mulai kerjakan** (Start), then **Siap** (Ready). `ready_at` is filled.
4. In the Kasir, on the **Ambil nanti** tab, tap **Bayar … & serahkan** (Pay … & hand over) and take cash. `paid_at` and `collected_at` are filled, `status` becomes `completed`.
5. Create one more, then **Batalkan pesanan** (Cancel order) from ⋯. `status` becomes `cancelled`.

Payment through `link`, also a deposit, can only be tried with real money. Use a cheap item.

## Moving to the client's shop

Ask the shop owner to create a key.

Start with a key without **Bisa mengubah** (Can change). Everything you send to a real shop takes effect at once, so add those rights last and start with one item.

Compare one week with the [Reports page](/pos/integration/sales#matching-the-report) before you use it for bookkeeping.
