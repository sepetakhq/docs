---
title: Integration API
description: Connect an ERP, accounting, a warehouse or an order bot to a Sepetak shop. Server to server, with an API key, on every plan.
slug: /pos/integration
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Integration API

Connect accounting, an ERP, a warehouse, payroll software or an order bot to a shop. Your server makes the calls, with a key from the shop owner.

- **Address:** `https://api.sepetak.com/merchant/v1`
- **Key:** `sak_…`, created by the [shop owner](/pos/integration/create-key)
- **Plan:** all, including Gratis (the free plan). The [limit per minute](/pos/integration/limits) follows the plan
- **Specification:** [`openapi.json`](https://api.sepetak.com/merchant/v1/openapi.json) (OpenAPI 3.1), opens without a key

## Start

1. [Create a key](/pos/integration/create-key) in the backoffice, or send that page to the shop owner
2. Make your [first call](/pos/integration/first-call), about five minutes
3. Choose your job below

## Using AI? Copy this prompt

<CopyPrompt text="Read https://docs.sepetak.com/llms.txt first, follow its Integration API rules exactly, and open the pages you need from it. Then write a server-side program that connects my system to my Sepetak shop. Read the API key from the environment variable SEPETAK_KEY; never ask me to paste it, print it or write it in a file. Start with GET /key to list the shops, then ask me what to sync and where to store it." />

## What do you want to do?

### Sales and money

<div className="cards small">
<div className="pick">

#### [Copy sales](/pos/integration/sales)

Every order and every change.

</div>
<div className="pick">

#### [Webhooks](/pos/integration/webhooks)

Hear it as soon as something changes.

</div>
<div className="pick">

#### [Reports](/pos/integration/reports)

Sales, profit and loss, and tax.

</div>
<div className="pick">

#### [Book sales to a journal](/pos/integration/journal)

Sales into accounting.

</div>
<div className="pick">

#### [Match money with the bank](/pos/integration/bank-matching)

Transfers and Saldo withdrawals.

</div>
<div className="pick">

#### [Expenses](/pos/integration/expenses)

Copy or send costs and bills.

</div>
</div>

### Products and stock

<div className="cards small">
<div className="pick">

#### [Products and stock](/pos/integration/products)

Copy products and each outlet's stock.

</div>
<div className="pick">

#### [Change prices and products](/pos/integration/edit-products)

Prices, new products and photos.

</div>
<div className="pick">

#### [Variants, toppings and categories](/pos/integration/variants)

Sizes, options and their groups.

</div>
<div className="pick">

#### [Change stock](/pos/integration/edit-stock)

Received, counted and sold out.

</div>
<div className="pick">

#### [Recipes and production](/pos/integration/recipes)

Ingredients and what the kitchen made.

</div>
<div className="pick">

#### [Transfers between outlets](/pos/integration/transfers)

Send and receive goods.

</div>
<div className="pick">

#### [Suppliers and purchase orders](/pos/integration/purchases)

Copy purchases into your system.

</div>
</div>

### Orders

<div className="cards small">
<div className="pick">

#### [Create an order](/pos/integration/create-order)

From a WhatsApp bot or an app.

</div>
<div className="pick">

#### [Orders from GoFood or your own website](/pos/integration/outside-orders)

Already paid somewhere else.

</div>
<div className="pick">

#### [Tables and reservations](/pos/integration/tables)

Free tables and guests' orders.

</div>
<div className="pick">

#### [Change an order](/pos/integration/edit-order)

Tracking number, ready, paid or cancelled.

</div>
</div>

### Customers, staff and shop

<div className="cards small">
<div className="pick">

#### [Customers](/pos/integration/customers)

Copy them to a CRM.

</div>
<div className="pick">

#### [Customer points](/pos/integration/points)

Show and give points.

</div>
<div className="pick">

#### [Promotions and vouchers](/pos/integration/promotions)

Create them from your system.

</div>
<div className="pick">

#### [Attendance for payroll](/pos/integration/attendance)

Hours worked and commission.

</div>
<div className="pick">

#### [Holidays and announcements](/pos/integration/holidays)

Close and open the shop.

</div>
</div>

## What the API cannot do

- Withdraw Saldo (the balance held by Sepetak), refund payments that Sepetak received, or take cash
- Book a courier. The tracking number [can be sent](/pos/integration/edit-order)
- Redeem points, or delete customer data
- PINs, pay per person, or changes to staff data
- Shop settings other than holidays and announcements

All of these stay in the backoffice or Kasir (the till app).

Before real use, read [Errors](/pos/integration/errors), [Limits](/pos/integration/limits) and [Testing](/pos/integration/testing). Use is governed by the [API terms](https://sepetak.com/syarat/api).
