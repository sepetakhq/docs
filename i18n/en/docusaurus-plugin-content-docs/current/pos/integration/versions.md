---
title: Versions
description: v1 only gets additions. What may change without notice, and what may not.
sidebar_position: 53
---

# Versions

The version is in the address: `/merchant/v1`. This version only gets additions.

**Can happen at any time**, so prepare your program:

- New fields in answers. Ignore the ones you do not know.
- New values, for example a `status`, `channel` or `method` that did not exist before. Treat them as "other", do not stop.
- New endpoints, new optional parameters and new error codes.

**Will not happen in v1:** a field is removed, renamed or gets another meaning.

If there is a v2 one day, v1 keeps working for at least 12 months after the announcement, and key owners are told by email.

Store a cursor as text, exactly as it is. Its content and length can change.

## History

| When          | Change                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| December 2026 | v1 opened for the first time: reading, changing, orders and payments from outside, tables, promotions, expenses, attendance, webhooks |
