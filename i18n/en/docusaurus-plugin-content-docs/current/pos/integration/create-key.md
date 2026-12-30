---
title: Create a key
description: The shop owner creates an API key in Pengaturan › Domain & API › Kunci API, chooses what it may see, and can revoke it at any time.
sidebar_position: 2
---

# Create a key

Only the shop owner can create a key. If you are the developer, send this page to the shop owner.

## Steps

1. In the backoffice, open **Pengaturan › Domain & API** (Settings › Domain & API), then find **Kunci API** (API keys). In a shop without an online store, it is called **API & asisten AI** (API & AI assistant).
2. Tap **+ Tambah kunci API** (Add API key).
3. Fill in **Nama** (Name) with the name of the system, for example `ERP Gudang`. Create one key per system, so you can stop each one separately.
4. Do you have more than one shop? Tick the shops under **Toko yang dibuka** (Shops it opens).
5. **Izin** (Rights): leave it empty if you are not sure. You can change it later without changing the key.
6. **Berlaku** (Valid for): the default is 1 year.
7. Enter your password, then tap **Buat kunci** (Create key).
8. Copy the key that starts with `sak_`. It is shown only once. **Info untuk pengembang** (Info for the developer) below it is safe to send by chat, and can be opened again later.

An account that signs in with Google must create a password first.

## Rights

Every key can read orders, products, stock, transfers, promotions, reservations, shop settings and sales reports. Orders include the cashier's name, and the corrections report includes the name of the person who gave a discount. Bank account numbers, PINs and pay per person can never be opened.

### Can also see

| Tick                                                       | Name in the API    | What it opens                                                                                                                                                                                        |
| ---------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data pelanggan** (Customer data)                         | `customer_contact` | The buyer's name, phone, email, address, map point and notes. Also the notes on suppliers and purchase orders. Tick it only if it is really needed.                                                  |
| **Harga modal & resep** (Cost & recipes)                   | `cost`             | Product costs and recipes, the purchase prices on purchase orders, and the profit and loss report.                                                                                                   |
| **Keuangan** (Finance)                                     | `finance`          | [Expenses](/pos/integration/expenses), [cash shifts, Saldo and withdrawals](/pos/integration/bank-matching). Pay is visible too, as one amount in expenses, without names. It cannot withdraw money. |
| **Data kru** (Staff data)                                  | `staff`            | [Names, roles, attendance, schedules and commission](/pos/integration/attendance). Tell the staff if their data is sent to another system.                                                           |
| **Pemasok & pesan barang** (Suppliers and purchase orders) | `purchases`        | [Suppliers and purchase orders](/pos/integration/purchases). Older keys do not have this right.                                                                                                      |

Without the right **Data pelanggan** or **Harga modal & resep**, the fields are still there but hold `null`. A promotion's `code` and an order's `voucher_code` hold `null` without **Promo & poin** (Promotions & points). Finance, staff and supplier lists answer `403 right_required`. `GET /key` tells you which rights are on, so you know whether `null` means empty or not allowed.

### Can change

| Tick                                              | Name in the API    | What it can do                                                                                                                                       |
| ------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stok** (Stock)                                  | `write_stock`      | Add, reduce and set stock, mark items as sold out, send to another outlet, and record production.                                                    |
| **Harga & produk** (Prices & products)            | `write_products`   | Change prices, and create and change products, variants, toppings, categories and photos.                                                            |
| **Pesanan** (Orders)                              | `write_orders`     | Create orders, table orders, reservations and customers. Ship, complete, and cancel unpaid ones.                                                     |
| **Pembayaran dari luar** (Outside payments)       | `write_payments`   | [Record money received outside Sepetak](/pos/integration/outside-orders), undo it, and confirm transfers.                                            |
| **Promo & poin** (Promotions & points)            | `write_promotions` | [Create and change promotions and vouchers](/pos/integration/promotions), see their codes, and [give and take away points](/pos/integration/points). |
| **Pengeluaran** (Expenses)                        | `write_expenses`   | [Record and change expenses](/pos/integration/expenses). **Keuangan** is turned on with it.                                                          |
| **Libur & pengumuman** (Holidays & announcements) | `write_shop`       | [Close and open the shop or an outlet](/pos/integration/holidays), and change the announcement.                                                      |

Tick only what the system uses. A call without its right answers `403 right_required`. Some calls need two rights: sending a recipe needs **Harga & produk** and **Harga modal & resep**; adding a customer or changing the phone number on a reservation or order needs **Pesanan** and **Data pelanggan**. Prices changed with a key are logged, both the old and the new price.

### Adding a right later

Was a right added after the data was copied? Read everything once more from the start, without a cursor. Old data that was `null` is not sent again by itself.

## Storing the key

- Store it on a server, for example as an environment variable. Not in a phone app, a web page or Git.
- Send the key in a message that deletes itself, separate from the other info.
- Leaked? Tap **Cabut** (Revoke) now. The key stops at once.

## When a key stops

| Event                          | The key                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| It expires                     | Stops and cannot be turned on again. Tap **Perpanjang** (Extend) before the date. Already past it? **Buat pengganti** (Create a replacement). |
| It is revoked                  | Stops at once.                                                                                                                                |
| The owner changes the password | Keeps working.                                                                                                                                |
| The plan drops to Gratis       | Keeps working, at 30 requests per minute.                                                                                                     |
| The shop is suspended          | Pauses, `403 shop_suspended`.                                                                                                                 |

All owners of the shop get an email when a key is created and 7 days before it expires.

## Change keys without stopping

Two keys can work at the same time. Create a second key, put it in your system, check that **Terakhir dipakai** (Last used) on the new key moves, then revoke the old one. Cursors you have saved still work with the new key.
