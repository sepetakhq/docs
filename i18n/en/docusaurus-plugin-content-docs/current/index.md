---
title: Sepetak Docs
description: Three ways to connect a program to a Sepetak shop. Start here to choose the right one.
slug: /
sidebar_position: 1
hide_table_of_contents: true
---

# Connect your program to Sepetak

There are three ways in. Choose by what you want to build.

<div className="cards">
<div className="pick">

## [Merchant API](/merchant)

Connect an ERP, accounting, a warehouse or an order bot to a shop.

- From server to server
- A `sak_…` key from the shop owner
- From the Mula plan

[First call →](/merchant/mulai)

</div>
<div className="pick">

## [Storefront API](/storefront)

Build your own shopping site for buyers, from the catalogue to checkout.

- From a server or a web page
- No key
- All plans

[Quickstart →](/guide/quickstart)

</div>
<div className="pick">

## [AI assistant (MCP)](/mcp)

Ask questions or give a shop instructions through Claude, ChatGPT or another assistant.

- Sign in with a Sepetak account, or use an `spk_…` key
- No program to write
- All plans

[Connect an assistant →](/mcp)

</div>
</div>

A key for one does not work for another. Using more than one? Read [Conventions](/konvensi) first: each one writes quantities differently.

## Building with AI?

Give your coding assistant this address. It lists all the pages, the rules it must follow, and the specs:

```text
https://docs.sepetak.com/en/llms.txt
```

Every guide page is also available as Markdown: add `.md` to the end of its address, or tap **Copy page**. Ready-made prompts are on the first page of each API.
