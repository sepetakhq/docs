---
title: Tables and reservations
description: See which tables are free, record reservations from a website or bot, and send guests' orders to the kitchen.
sidebar_position: 32
---

# Tables and reservations

For a reservation page on a website, or an app for ordering from the table. Writing needs the right **Pesanan** (Orders); reading guest names needs **Data pelanggan** (Customer data). The shop must turn on Meja (Tables) and, for reservations, Reservasi (Reservations).

| Call                                          | What it does                                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `GET /shops/{shop}/tables`                    | The tables of one outlet and their state now                                                                        |
| `GET /shops/{shop}/reservations`              | All reservations, with a cursor                                                                                     |
| `GET /shops/{shop}/reservations/{id}`         | One reservation                                                                                                     |
| `POST /shops/{shop}/reservations`             | A new reservation                                                                                                   |
| `PATCH /shops/{shop}/reservations/{id}`       | Change the time, number of guests, table or name. Changing the phone number also needs the right **Data pelanggan** |
| `POST /shops/{shop}/reservations/{id}/cancel` | Cancel it. The table is free again                                                                                  |

## Reservations

This program looks for a table that is big enough and not booked at that time, then records the reservation.

```python title="reservation.py"
import sys
from datetime import datetime, timedelta, timezone
from sync import API, get, db, json, copy_list, session, shops  # the file from /pos/integration/sales; copies first

NUMBER, GUESTS = sys.argv[1] if len(sys.argv) > 1 else 'web-1', 4
START = datetime.now(timezone.utc).replace(hour=12, minute=0, second=0, microsecond=0) + timedelta(days=2)  # 19:00 WIB
END = START + timedelta(minutes=90)

shop = f'/shops/{shops[0]}'
copy_list(shop + '/reservations')
taken = set()
for (body,) in db.execute('SELECT body FROM copies WHERE list_path = ?', (shop + '/reservations',)):
    r = json.loads(body)
    if r['external_id'] == NUMBER:
        print(NUMBER, 'already exists:', r['status'], r['starts_at'], r['table_name'])
        sys.exit()
    starts = datetime.fromisoformat(r['starts_at'].replace('Z', '+00:00'))
    if r['status'] in ('booked', 'seated') and starts < END and START < starts + timedelta(minutes=r['duration_minutes']):
        taken.add(r['table_id'])

fits = [t for t in get(shop + '/tables')['data'] if t['active'] and t['seats'] >= GUESTS and t['id'] not in taken]
if not fits:
    sys.exit('Full. Offer another time.')
table = min(fits, key=lambda t: t['seats'])
r = session.post(API + shop + '/reservations', timeout=30, json={
    'external_id': NUMBER, 'table_id': table['id'], 'party_size': GUESTS, 'starts_at': START.isoformat(),
    'customer': {'name': 'Nadia', 'phone': '081234567890'}, 'note': 'One high chair'})
if r.status_code not in (200, 201):
    sys.exit(f'{r.status_code} {r.text}')
print(r.json()['status'], r.json()['starts_at'], r.json()['table_name'])   # tell the guest
```

- At most 300 new reservations per hour per shop. Sending the same one again does not count.
- The reservation is confirmed at once, and Kasir (the till app) at that outlet is told. **We do not tell the guest**, not even when the time changes. That is your job.
- Sepetak only refuses two reservations at the same table (`409 table_taken`). Ask the shop how many guests it can serve.
- Without `table_id`, the shop chooses the table. Without `duration_minutes`, the table is held for 90 minutes.
- `external_id` is your number, used once, without a name or phone number in it.
- Did a guest ask to have their data deleted? The reservation comes again without a name. Delete it in your system too.
- Only reservations that are still `booked` can be changed or cancelled. The outlet cannot be changed: cancel it, then create it again.

## Orders from the table

`POST /shops/{shop}/orders` with `pay_by` `at_kasir` and `table_id`. The kitchen sees it at once, and the guests pay at the end.

```python title="table.py"
import sys
from datetime import date
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
table = next(t for t in get(shop + '/tables')['data'] if t['active'])
coffee = next(p for p in get(shop + '/menu')['products'] if p['name'] == 'Kopi Susu Gula Aren' and p['orderable'])
r = session.post(API + shop + '/orders', timeout=30, json={
    'external_id': f'meja-{date.today()}-1',                  # one number for each round
    'pay_by': 'at_kasir',
    'table_id': table['id'],
    'covers': 2,
    'lines': [{'product_id': coffee['id'], 'variant_id': next(v['id'] for v in coffee['variants'] if v['orderable']), 'qty': 1}],
})
if r.status_code not in (200, 201):
    sys.exit(f'{r.status_code} {r.text}')
print(r.json()['number'], r.json()['table_name'], r.json()['total'])
```

- Do the guests want more? Send a new order for the same table. A table that is not `free` still accepts orders.
- The price is always the shop's price, plus tax and service charge. Do you want to show the total first? [Get a quote](/pos/integration/create-order) with the same `table_id`.
- The order has no page for the buyer: `track_url` is `null`.
- Sent by mistake? While it is not paid, only Kasir can cancel it, through Meja. The API answers `409 void_required`.
- Guests pay at Kasir. Did they pay by transfer, the shop's QRIS or a card machine (EDC) outside Kasir? [Record the payment](/pos/integration/edit-order#record-a-payment).
- `as_of` in the list of tables is usually `null`. If it holds a time, the outlet's Komputer kasir (Till computer) has not been connected since then, so later orders are not visible yet.
