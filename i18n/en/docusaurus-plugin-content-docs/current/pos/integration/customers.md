---
title: Customers
description: Copy the customer list to your CRM, add new customers, and delete those who ask to have their data deleted.
sidebar_position: 40
---

# Customers

`GET /shops/{shop}/customers` has everyone who ever ordered and left a phone number: name, phone number, email, points, and when they last came. Needs the right **Data pelanggan** (Customer data).

It works the same way as [orders](/pos/integration/sales):

```python title="customers.py"
from sync import db, copy_list, shops

for s in shops:
    copy_list(f'/shops/{s}/customers')
print(db.execute("SELECT COUNT(*) FROM copies WHERE list_path LIKE '%/customers'").fetchone()[0], 'customers')
```

`customer_id` on an order points to the `id` in this list.

Only one person? `GET /shops/{shop}/customers/{id}`.

## Add and rename

`POST /shops/{shop}/customers` adds a customer before their first order. It needs the rights **Pesanan** (Orders) and **Data pelanggan**.

```json
{"phone": "081234567890", "name": "Nadia"}
```

- The phone number is the person. A number that already exists is answered with `200` and the existing customer, and the name you sent is not saved.
- `PATCH /shops/{shop}/customers/{id}` changes the name. The phone number cannot be changed: another number means another customer.
- The buyer fills in the email address when ordering.

## Those who ask to be deleted

Buyers have the right to ask for their data to be deleted. The shop deletes it in Sepetak, then the row comes as:

```json
{"id": "0192d1c0-0000-7000-8000-0000000000c1", "deleted": true}
```

**Delete everything you keep about that person**, also outside this copy, **and do not send them again**. We keep nothing about them, so we cannot refuse: they would be recorded again against their will. Their orders are also sent again without a name.

Every read without a cursor names everyone who was ever deleted, so an old copy finds out too. You can skip IDs you do not know.

## Using the data

The shop keeps these contacts to serve orders. Nobody has agreed to promotional messages. Keep only what you need.
