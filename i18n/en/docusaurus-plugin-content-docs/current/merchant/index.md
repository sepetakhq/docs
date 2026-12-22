---
title: Merchant API
description: Connect an ERP, accounting, warehouse or order bot to a Sepetak shop. Server to server, with an API key, from the Mula plan.
slug: /merchant
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Merchant API

Connect your ERP, accounting, warehouse, payroll software or order bot to a Sepetak shop. Your server makes the calls, with an API key from the shop owner.

- **Address:** `https://api.sepetak.com/merchant/v1`
- **Key:** `sak_…`, created by the [shop owner](/merchant/kunci)
- **Plan:** from Mula. Want to try it first? There are [30 free days for developers](/merchant/uji-coba)
- **Reference:** [all addresses and fields](/merchant/api)
- **Specification:** [`openapi.json`](https://api.sepetak.com/merchant/v1/openapi.json) (OpenAPI 3.1), opens without a key

## Using AI? Copy this prompt

<CopyPrompt text="Read https://docs.sepetak.com/en/llms.txt first, follow its Merchant API rules exactly, and open the pages you need from it. Then write a server-side program that connects my system to my Sepetak shop. Read the API key from the environment variable SEPETAK_KEY; never ask me to paste it, print it or write it in a file. Start with GET /key to list the shops, then ask me what to sync and where to store it." />

## Choose your task

### Sales and money

| What you want to do                        | Read                                                 | Right on the key                                            |
| ------------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------------- |
| Copy sales to another system               | [Copy sales](/merchant/penjualan)                    | None needed                                                 |
| Get a notice as soon as something changes  | [Webhooks](/merchant/webhook)                        | None needed                                                 |
| Get sales, profit and loss, or tax figures | [Reports](/merchant/laporan)                         | Harga modal & resep (Cost & recipes), for profit and loss   |
| Book sales in accounting                   | [Book sales to a journal](/merchant/jurnal)          | None needed                                                 |
| Match incoming money and Saldo withdrawals | [Match money with the bank](/merchant/cocokkan-uang) | Keuangan (Finance), Pembayaran dari luar (Outside payments) |
| Copy or send expenses and bills            | [Expenses](/merchant/pengeluaran)                    | Keuangan (Finance), Pengeluaran (Expenses)                  |

### Products and stock

| What you want to do                                  | Read                                                          | Right on the key                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Copy products and stock                              | [Products and stock](/merchant/produk-stok)                   | None needed                                                                            |
| Send prices, products and photos                     | [Change prices and products](/merchant/harga-produk)          | Harga & produk (Prices & products)                                                     |
| Set up sizes, toppings and categories                | [Variants, toppings and categories](/merchant/varian-topping) | Harga & produk (Prices & products)                                                     |
| Send incoming goods, count results or sold-out items | [Change stock](/merchant/ubah-stok)                           | Stok (Stock)                                                                           |
| Send recipes and kitchen output                      | [Recipes and production](/merchant/resep-produksi)            | Harga & produk (Prices & products), Harga modal & resep (Cost & recipes), Stok (Stock) |
| Move goods between outlets                           | [Transfers between outlets](/merchant/transfer)               | Stok (Stock)                                                                           |

### Orders

| What you want to do                                   | Read                                                             | Right on the key                                          |
| ----------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------- |
| Take orders from a WhatsApp bot or an app             | [Create an order](/merchant/buat-pesanan)                        | Pesanan (Orders)                                          |
| Enter orders already paid somewhere else              | [Orders from GoFood or your own website](/merchant/pesanan-luar) | Pesanan (Orders), Pembayaran dari luar (Outside payments) |
| Take reservations and orders from a table             | [Tables and reservations](/merchant/meja)                        | Pesanan (Orders)                                          |
| Send a tracking number, mark ready, paid or cancelled | [Change an order](/merchant/ubah-pesanan)                        | Pesanan (Orders)                                          |

### Customers, staff and shop

| What you want to do                    | Read                                          | Right on the key                                                   |
| -------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| Copy customers to a CRM                | [Customers](/merchant/pelanggan)              | Data pelanggan (Customer data)                                     |
| Show and give points                   | [Customer points](/merchant/poin)             | Data pelanggan (Customer data), Promo & poin (Promotions & points) |
| Create promotions and voucher codes    | [Promotions and vouchers](/merchant/promo)    | Promo & poin (Promotions & points)                                 |
| Send working hours to payroll software | [Attendance for payroll](/merchant/absensi)   | Data kru (Staff data)                                              |
| Close the shop for a holiday           | [Holidays and announcements](/merchant/libur) | Libur & pengumuman (Holidays & announcements)                      |

## What the API cannot do

- Withdraw Saldo (the balance held by Sepetak), refund payments that Sepetak received, or take cash
- Book a courier. The tracking number [can be sent](/merchant/ubah-pesanan)
- Redeem points, or delete customer data
- PINs, pay per person, or changes to staff data
- Shop settings other than holidays and announcements

All of these stay in the backoffice or Kasir (the till app).

Just starting? [Create a key](/merchant/kunci), then make your [first call](/merchant/mulai). It takes about five minutes.

Before real use, read [Errors](/merchant/kesalahan), [Limits](/merchant/batas) and [Testing](/merchant/uji-coba). Use is governed by the [API terms](https://sepetak.com/syarat/api).
