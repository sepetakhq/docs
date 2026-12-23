---
title: Customer points
description: Show points in your app, and give or take points from outside Kasir.
sidebar_position: 41
---

# Customer points

For your own member app or loyalty program. Needs the right **Data pelanggan** (Customer data) to view, **Promo & poin** (Promotions & points) to change, and **Pesanan** (Orders) to add customers.

| Call                                       | What it does                                            |
| ------------------------------------------ | ------------------------------------------------------- |
| `GET /shops/{shop}/loyalty`                | How to get points, what they are worth, and the rewards |
| `GET /shops/{shop}/customers/{id}/points`  | The points history of one customer, 50 per page         |
| `POST /shops/{shop}/customers/{id}/points` | Give points, or take them with a negative number        |

```python title="points.py"
import sys
from datetime import date
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
def send(path, body, **header):
    r = session.post(API + shop + path, json=body, headers=header, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

rules = get(shop + '/loyalty')
if not rules['enabled']:
    print('This shop has not turned on points.')
    sys.exit()

nadia = send('/customers', {'phone': '081234567890', 'name': 'Nadia'})          # already there? then that is the answer
send(f"/customers/{nadia['id']}/points", {'points': 50, 'note': 'Birthday bonus'},
     **{'Idempotency-Key': f"ultah-{date.today().year}-{nadia['id']}"})         # once a year

history = get(f"{shop}/customers/{nadia['id']}/points")
print('Points now', history['points'])
for p in history['data']:
    print(p['at'][:10], p['kind'], p['points'], p['order_number'] or p['note'] or '')
```

- Points from orders are added by themselves, as long as the order has a phone number. Do not add them again.
- A wrong call is undone with the opposite call, with a new `Idempotency-Key`.
- You cannot take more points than the customer has: `409 points_short`. After an order is cancelled, points can go negative by themselves.
- **Points can only be redeemed at Kasir (the till app).** Show `rewards` and `point_value` in your app, then send the buyer to the shop.
- The shop owner gets an email, at most once a day for each key, that this key changed promotions or points.
