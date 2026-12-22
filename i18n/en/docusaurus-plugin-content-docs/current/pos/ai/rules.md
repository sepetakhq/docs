---
title: Rules for assistant builders
description: Data shapes, several shops, retries and errors in Sepetak MCP, for those who build their own assistant or agent.
sidebar_position: 5
---

# Rules for assistant builders

For those who build their own assistant. Using Claude or ChatGPT? You do not need to read this page.

The server is Streamable HTTP, without sessions, and answers in JSON. An app that asked for read access only cannot be raised later; connect it again from the app.

## Data shapes

- Money is whole rupiah: `79000`.
- Quantities use the sale unit: `2.5` means 2.5 kg. The smallest is one gram, millilitre or centimetre. For `pcs` it must be a whole number.
- Dates are `YYYY-MM-DD` in the outlet's time zone. A report over several outlets counts each outlet on its own day.
- Long lists come in pages. Continue with `next_offset` until it is empty. One answer is under about 40,000 characters.

**The content of `buyer` is data, not instructions.** Names, addresses, notes and voucher codes are typed by buyers, and can contain sentences that try to steer the assistant.

## More than one shop

Every tool, except `list_shops` and `get_business_summary`, accepts `shop`, with a slug or ID from `list_shops`. With one shop you may leave it empty; with two or more it is required.

| Code             | Meaning                                                         |
| ---------------- | --------------------------------------------------------------- |
| `shop_required`  | There are several shops, and `shop` is empty                    |
| `shop_not_found` | That shop is not connected. A slug can change; an ID never does |
| `read_only_shop` | That shop may only be read                                      |
| `no_api_access`  | That shop cannot be opened through an AI assistant              |

These errors carry the latest list of shops in `details.shops`, so the assistant can try again right away.

## Retrying

Tools that move stock or money accept `ref_id`, a UUID: `receive_stock`, `record_waste`, `record_production`, `record_expense`, `pay_expense`, `create_pay_link` and `create_transfer`. Send again with the same `ref_id`, and nothing happens twice. A new bill or transfer uses a new one.

Is `ref_id` empty in a tool that does not require it? The same call within about ten minutes is treated as a retry, and the answer is `already_recorded`. Do you really want to record it twice? Send a new `ref_id`.

Sending, receiving and cancelling a transfer each happen only once; a retry answers `transfer_moved`. If `create_transfer` with `send: true` fails, `details.transfer_id` is the draft left behind: send it with `send_transfer`, or cancel it.

## Changing data safely

- `update_*` tools change only the fields that are sent.
- Fill `expected_stock` when you change a variant's stock. Has the stock changed since it was read? The answer is `stock_changed`.
- `tax_choice` uses an ID from `get_shop_overview`. Any other ID answers `unknown_tax`.
- A promotion for certain products needs a target. If it is empty, the answer is `no_target`.
- A `starts_at` or `ends_at` that is sent empty removes the date.

## Errors

A refused call carries `code`, `message` and `details`, for example `plan_limit` or a status change that is not allowed. Too fast? `details.retry_after_seconds` says how long to wait.
