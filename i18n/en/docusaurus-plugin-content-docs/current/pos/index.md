---
title: POS
description: Three ways to connect a program to the till, online store, stock and reports. Start here to choose the right one.
slug: /pos
sidebar_position: 2
hide_table_of_contents: true
---

import Petak from '@site/src/components/Petak';

# POS

Till, online store, stock and reports in one system. There are three ways to connect your program; choose by what you want to build.

## Choose the way

<div className="cards">
<div className="pick">

<Petak lit="048" />

### [Integration API](/pos/integration)

Shop data flows to your system and back: sales, stock, products, orders and expenses.

- Server to server
- A `sak_…` key from the shop owner
- From the Mula plan

</div>
<div className="pick">

<Petak lit="01235" />

### [Storefront API](/pos/storefront)

A shopping site you build yourself, from catalogue to payment, with the same stock as the till.

- From a web page or a server
- No key
- All plans

</div>
<div className="pick">

<Petak lit="13457" />

### [AI assistant](/pos/ai)

Ask questions or give instructions in plain sentences, from Claude, ChatGPT and others.

- No program to write
- Sign in with a Sepetak account
- All plans

</div>
</div>

## The most common jobs

<div className="cards small">
<div className="pick">

### [Copy sales](/pos/integration/sales)

Every order in your system, always complete.

</div>
<div className="pick">

### [Book sales to a journal](/pos/integration/journal)

From sales to a balanced journal.

</div>
<div className="pick">

### [Orders from GoFood](/pos/integration/outside-orders)

Into the kitchen, stock and reports.

</div>
<div className="pick">

### [Send stock](/pos/integration/edit-stock)

Goods received and counts from a warehouse.

</div>
<div className="pick">

### [Checkout](/pos/storefront/checkout)

From cart to order on your site.

</div>
<div className="pick">

### [Connect Claude or ChatGPT](/pos/ai/connect)

Done in a few minutes.

</div>
</div>

## Using more than one?

Read [Conventions](/pos/conventions) first. A key for one does not work for another, and quantities are written differently: 1.25 kg is `1.25` in the Integration API and `1250` in the Storefront API.
