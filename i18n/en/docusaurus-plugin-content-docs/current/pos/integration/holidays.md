---
title: Holidays and announcements
description: Close the shop or one outlet for a holiday, and change the announcement in the online shop, from your calendar.
sidebar_position: 44
---

# Holidays and announcements

Needs the right **Libur & pengumuman** (Holidays & announcements).

| Call                                        | What happens                                                 |
| ------------------------------------------- | ------------------------------------------------------------ |
| `PUT /shops/{shop}/holiday`                 | The whole shop is on holiday, now or starting on `starts_on` |
| `DELETE /shops/{shop}/holiday`              | Opens it again, or cancels a coming holiday                  |
| `PUT /shops/{shop}/outlets/{id}/holiday`    | One outlet is on holiday. The online shop stays open         |
| `DELETE /shops/{shop}/outlets/{id}/holiday` | That outlet opens again                                      |
| `PUT /shops/{shop}/announcement`            | Changes the line at the top of the online shop               |

```python title="holiday.py"
import sys
from datetime import date, timedelta
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

starts = date.today() + timedelta(days=30)
reopens = starts + timedelta(days=3)
if len(sys.argv) > 2:                                         # python3 holiday.py 2027-03-09 2027-03-15
    starts, reopens = map(date.fromisoformat, sys.argv[1:3])

shop = f'/shops/{shops[0]}'
def send(path, body):
    r = session.put(API + shop + path, json=body, timeout=30)
    if r.status_code != 200:
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

holiday = send('/holiday', {'starts_on': str(starts), 'reopens_on': str(reopens)})
send('/announcement', {'enabled': True, 'text': f'Closed {starts:%d/%m} to {reopens - timedelta(days=1):%d/%m}'})
print('Closed now:', holiday['closed'], get(shop)['holiday'])
```

- `reopens_on` is the day the shop **opens again**, not the last day of the holiday. Closed today only? Fill in tomorrow.
- `"reopens_on": null` means closed until someone opens it.
- A holiday stops new online orders and [orders through the API](/pos/integration/create-order), except those [already paid elsewhere](/pos/integration/outside-orders). **Kasir (the till app) can still sell.** Older orders can still be paid, and we do not tell the buyers.
- The shop and each outlet have their own holidays. An outlet whose own holiday is not over stays closed after the shop opens.
- A holiday for the whole shop can be sent 120 times per hour, opening it included. Send it when the calendar changes, not every minute.
- An announcement has at most 120 characters.

## Shop settings

`GET /shops/{shop}` lists the features that are on, tax, payment methods, couriers and delivery apps (ojol). `GET /shops/{shop}/outlets` lists the same things per outlet, plus `opening_hours` for people to read: orders outside those hours are still accepted. Apart from holidays and announcements, settings can only be changed in the backoffice.
