---
title: Attendance for payroll
description: Get staff working hours, overtime, schedules and commission into your payroll software, and know when the numbers are final.
sidebar_position: 43
---

# Attendance for payroll

Needs the right **Data kru** (Staff data). Read only: clock-in times, schedules and overtime approval are still handled in Sepetak. PINs, photos and pay per person are never in the API.

| Call                                   | Contents                                                                |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `GET /shops/{shop}/staff`              | All staff, also those who left. Match the `id` with your employees once |
| `GET /shops/{shop}/attendance`         | Clock-in and clock-out times, lateness, overtime, and who did not come  |
| `GET /shops/{shop}/schedule`           | Shifts and days off, also for days to come                              |
| `GET /shops/{shop}/reports/commission` | The commission of each person                                           |

Attendance and schedule: at most 31 days per call. Commission follows the [other reports](/pos/integration/reports), 366 days.

```python title="attendance.py"
import csv, sys
from collections import defaultdict
from datetime import date, timedelta
from sync import get, shops  # the file from /pos/integration/sales; copies first

end = date.today()
start = end - timedelta(days=30)
if len(sys.argv) > 2:                                         # python3 attendance.py 2026-11-26 2026-12-25
    start, end = sys.argv[1:3]
shop = f'/shops/{shops[0]}'
names = {k['id']: k['name'] for k in get(shop + '/staff')['data']}
attendance = get(shop + '/attendance', **{'from': start, 'to': end})

totals = defaultdict(lambda: {'workdays': 0, 'work_min': 0, 'overtime_min': 0, 'late_min': 0, 'absent': 0})
incomplete = not_final = 0
for a in attendance['records']:
    t = totals[a['staff_id']]
    if a['worked_minutes'] is None:                           # no clock-in or clock-out time yet
        incomplete += 1
    else:
        t['workdays'] += 1
        t['work_min'] += a['worked_minutes']
    if a['overtime']['status'] == 'approved':                 # the shop has not approved the others
        t['overtime_min'] += a['overtime']['minutes']
    t['late_min'] += a['late_minutes']
    not_final += not a['final']
for a in attendance['absences']:
    totals[a['staff_id']]['absent'] += 1

with open('attendance.csv', 'w', newline='') as f:
    out = csv.writer(f)
    out.writerow(['employee', 'workdays', 'work_min', 'overtime_min', 'late_min', 'absent'])
    for id, t in totals.items():
        out.writerow([names.get(id, id), *t.values()])
print(open('attendance.csv').read())
print(incomplete, 'records without complete times,', not_final, 'not final')
```

- **The numbers can still change until `final` is `true`.** The shop's people correct times, a schedule changes, or a device that was offline sends later. `final` turns on after the shop pays the wages for that day in Sepetak. Does the shop not pay through Sepetak? Agree on a closing date with the shop, then get the data again on that date.
- Get the whole period again and replace your copy. A record the shop deletes simply disappears, without a marker.
- A forgotten clock-out time is `null`. We do not guess it, so ask the shop to correct it.
- A night shift counts on the day it starts, through `work_day`.
- `409 attendance_off` or `409 commission_off` means the feature is turned off. **That is not an empty list.** Keep your copy.
- A day without a schedule is not always a day off. A day off has `kind` `off`.
- Tell the staff that their data is sent to another system.
