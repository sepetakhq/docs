---
title: Copy sales
description: How to copy all orders with a cursor so your copy is always right, including offline sales and cancellations.
sidebar_position: 10
---

# Copy sales

`GET /shops/{shop}/orders` sends every order once, then every change to it. Online, Kasir (the till app) and table orders are in one list.

## How it works

```text
cursor = the saved one         (first time: empty)
repeat:
    GET /shops/{shop}/orders?limit=100&cursor=...
    save each order by id, replace the old one completely
    save next_cursor           (in the same database transaction)
until has_more = false
```

Run it every few minutes or every night. The code is the same.

Need it faster? A [webhook](/pos/integration/webhooks) tells you when to run it.

Four rules:

1. **Stop only when `has_more` is `false`.** `next_cursor` is always there, also on the last page, and a page may hold fewer rows than `limit`.
2. **Replace the whole order, do not merge.** If a buyer asks for their data to be deleted, the order is sent again with `customer: null`. Your copy must become empty too.
3. **The same order may arrive more than once.** Saving by `id` makes this safe.
4. **A row with `deleted: true`** holds only `id`. Delete it from your copy.

A cursor never expires. Was your server down for a week? Continue from the last cursor.

## Do not fetch by date

The sale date does not show what is new:

- **Offline sales arrive late.** Kasir sells without internet on Tuesday, and the data arrives on Thursday. `sale_date` stays Tuesday, `synced_at` holds Thursday.
- **A cancellation changes an old day.** A sale from Tuesday is cancelled on Wednesday. The order arrives again with `status` `cancelled`, `is_sale` `false` and `sale_total` 0.

The cursor handles both.

Need the sales of one day only? Copy everything with the cursor, then filter your copy by `sale_date` and `is_sale`. `sale_date` is the day the order was paid, the same as in **Laporan** (Reports). [There is an example below](#one-day-of-sales).

## The full program

This program copies the orders, products and stock of every shop on your key into one SQLite file. Run it as often as you like: it only fetches changes. If a shop's plan has run out or the shop is suspended, the program names it and stops with code 1, so your schedule can alert someone.

### Python

```python title="sync.py"
import json, os, sqlite3, sys, time
import requests

API = 'https://api.sepetak.com/merchant/v1'
session = requests.Session()
session.headers['Authorization'] = 'Bearer ' + os.environ['SEPETAK_KEY']

def get(path, **query):
    for wait in (2, 4, 8, 16, 32, 0):            # 0: the last try
        try:
            r = session.get(API + path, params=query, timeout=30)
        except requests.RequestException as e:
            problem, pause = str(e), wait
        else:
            if r.status_code == 200:
                return r.json()
            problem, pause = f'{r.status_code} {r.text}', int(r.headers.get('Retry-After', wait))
            if r.status_code != 429 and r.status_code < 500:
                break                            # other 4xx: trying again does not help
        if wait:
            time.sleep(pause)
    sys.exit(problem)

db = sqlite3.connect('shop.db')
db.execute('CREATE TABLE IF NOT EXISTS copies (list_path TEXT, id TEXT, body TEXT, PRIMARY KEY (list_path, id))')
db.execute('CREATE TABLE IF NOT EXISTS positions (list_path TEXT PRIMARY KEY, cursor TEXT)')

def copy_list(list_path):
    while True:
        saved = db.execute('SELECT cursor FROM positions WHERE list_path = ?', (list_path,)).fetchone()
        page = get(list_path, limit=100, cursor=saved[0] if saved else '')
        with db:                                 # data and cursor in one transaction
            for row in page['data']:
                if row.get('deleted'):
                    db.execute('DELETE FROM copies WHERE list_path = ? AND id = ?', (list_path, row['id']))
                else:
                    db.execute('REPLACE INTO copies VALUES (?, ?, ?)', (list_path, row['id'], json.dumps(row)))
            db.execute('REPLACE INTO positions VALUES (?, ?)', (list_path, page['next_cursor']))
        print(list_path.split('/')[-1], len(page['data']))
        if not page['has_more']:
            return

all_shops = get('/key')['shops']
shops = [s['id'] for s in all_shops if s['status'] == 'active']
for shop_id in shops:
    for name in ('orders', 'products', 'stock'):
        copy_list(f'/shops/{shop_id}/{name}')

stopped = [f"{s['name']}: {s['status']}" for s in all_shops if s['status'] != 'active']
if stopped:                                      # do not stay silent: their copy no longer grows
    sys.exit('Not copied. ' + ', '.join(stopped))
```

### One day of sales

This copies first, then writes yesterday's sales to `yesterday.csv`. To get another date, write it after the command: `python3 yesterday.py 2026-12-20`. One row per item, so the order total in the last column repeats: do not add it up.

```python title="yesterday.py"
import csv
from datetime import date, timedelta
from sync import db, json, sys                   # copies first

day = sys.argv[1] if len(sys.argv) > 1 else str(date.today() - timedelta(days=1))
total = 0
with open('yesterday.csv', 'w', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(['number', 'item', 'quantity', 'order_total'])
    for (body,) in db.execute("SELECT body FROM copies WHERE list_path LIKE '%/orders'"):
        order = json.loads(body)
        if order['sale_date'] == day and order['is_sale']:
            total += order['sale_total']
            for line in order['lines']:
                writer.writerow([order['number'], line['name'], line['qty'], order['sale_total']])
print(day, 'total', total)
```

### PHP

```php title="sync.php"
<?php
function get(string $path): array {
    foreach ([2, 4, 8, 16, 32, 0] as $wait) {            // 0: the last try
        $pause = $wait;
        $c = curl_init('https://api.sepetak.com/merchant/v1' . $path);
        curl_setopt_array($c, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . getenv('SEPETAK_KEY')],
            CURLOPT_HEADERFUNCTION => function ($c, $h) use (&$pause) {
                if (stripos($h, 'Retry-After:') === 0) $pause = (int) substr($h, 12);
                return strlen($h);
            },
        ]);
        $body = curl_exec($c);
        $status = curl_getinfo($c, CURLINFO_RESPONSE_CODE);   // 0: no connection
        if ($status === 200) return json_decode($body, true);
        if ($status >= 400 && $status < 500 && $status !== 429) break;
        if ($wait) sleep($pause);
    }
    fwrite(STDERR, "$status $body\n");
    exit(1);
}

$db = new PDO('sqlite:shop-php.db');
$db->exec('CREATE TABLE IF NOT EXISTS copies (list_path TEXT, id TEXT, body TEXT, PRIMARY KEY (list_path, id))');
$db->exec('CREATE TABLE IF NOT EXISTS positions (list_path TEXT PRIMARY KEY, cursor TEXT)');
$read = $db->prepare('SELECT cursor FROM positions WHERE list_path = ?');
$delete = $db->prepare('DELETE FROM copies WHERE list_path = ? AND id = ?');
$replace = $db->prepare('REPLACE INTO copies VALUES (?, ?, ?)');
$advance = $db->prepare('REPLACE INTO positions VALUES (?, ?)');

$stopped = [];
foreach (get('/key')['shops'] as $shop) {
    if ($shop['status'] !== 'active') {                  // do not stay silent: its copy no longer grows
        $stopped[] = "{$shop['name']}: {$shop['status']}";
        continue;
    }
    foreach (['orders', 'products', 'stock'] as $name) {
        $listPath = "/shops/{$shop['id']}/$name";
        do {
            $read->execute([$listPath]);
            $cursor = $read->fetchColumn() ?: '';
            $read->closeCursor();
            $page = get("$listPath?limit=100&cursor=" . urlencode($cursor));
            $db->beginTransaction();                     // data and cursor together
            foreach ($page['data'] as $row) {
                if (!empty($row['deleted'])) $delete->execute([$listPath, $row['id']]);
                else $replace->execute([$listPath, $row['id'], json_encode($row)]);
            }
            $advance->execute([$listPath, $page['next_cursor']]);
            $db->commit();
            echo "$name ", count($page['data']), "\n";
        } while ($page['has_more']);
    }
}
if ($stopped) {
    fwrite(STDERR, 'Not copied. ' . implode(', ', $stopped) . "\n");
    exit(1);
}
```

## Cannot save a cursor?

Some automation tools have no place to save things. Use `changed_since` with the time two days ago, once every night, and save by `id` as usual. Repeated data is not a problem.

```js title="nightly.mjs"
const API = 'https://api.sepetak.com/merchant/v1';
const headers = {Authorization: `Bearer ${process.env.SEPETAK_KEY}`};
const get = async (path) => {
  const r = await fetch(API + path, {headers, signal: AbortSignal.timeout(30_000)});
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
};

const shop = (await get('/key')).shops[0].id;
const since = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
const orders = new Map(); // replace with your own table or sheet
let page = {next_cursor: ''};
do {
  page = await get(
    `/shops/${shop}/orders?limit=200&changed_since=${since}&cursor=${encodeURIComponent(page.next_cursor)}`,
  );
  for (const o of page.data) orders.set(o.id, o);
} while (page.has_more);
console.log(orders.size, 'orders new or changed since', since);
```

`changed_since` counts from the moment a change reaches Sepetak, so offline sales and cancellations are included. It is normal for old orders to arrive too. If your tool is down for more than two days, run it once with an earlier time.

The time must include the zone, for example `2026-12-18T00:00:00Z`. Write a `+` sign in the address as `%2B`.

## Matching the report

| In the backoffice                                                                    | From the orders                                                       |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Laporan › Penjualan (Reports › Sales), **Total dibayar** (Total paid)                | Sum of `sale_total`                                                   |
| **Pesanan dibayar** (Paid orders)                                                    | Number of orders with `is_sale` `true`                                |
| Laporan › Pajak (Reports › Tax)                                                      | Sum of `tax_amount`, without online orders                            |
| Laporan › Laba-rugi (Reports › Profit and loss), **Pendapatan bersih** (Net revenue) | `sale_total` − `tax_amount` − `courier_cost`. Service charge included |
| Laba-rugi, cost                                                                      | `unit_cost` × `qty` of each line, rounded to the rupiah, then summed  |
| Laba-rugi, payment fees                                                              | Sum of `payments[].fee`                                               |
| Laba-rugi, ojol (delivery app) commission                                            | Sum of `ojol.fee`                                                     |

All of these use only orders with `is_sale` `true`, by `sale_date`. A line with `unit_cost` `null` was sold before its cost was filled in; Laba-rugi estimates it from the current cost and reports it in `cost_of_goods_estimated`. The shop's expenses are in [Expenses](/pos/integration/expenses), wasted goods in the [profit and loss report](/pos/integration/reports).

One figure does differ: **Menurut metode** (By method). For an order with a deposit, Laporan puts the whole value under the method of the final payment. The API lists each payment under its own method.

Only need the figures? Get them directly from [Reports](/pos/integration/reports). Need the journal? Continue to [Book sales to a journal](/pos/integration/journal).

## Other lists the same way

`sync.py` can copy all of these lists. Add the name to the `for name in` line:

| Name                                            | Content                                                              |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| `customers`                                     | [Customers](/pos/integration/customers)                              |
| `expenses`                                      | [Expenses](/pos/integration/expenses)                                |
| `cash-shifts`, `balance/entries`, `withdrawals` | [Cash shifts, Saldo and withdrawals](/pos/integration/bank-matching) |
| `transfers`                                     | [Transfers between outlets](/pos/integration/transfers)              |
| `suppliers`, `purchase-orders`                  | [Suppliers and purchase orders](/pos/integration/purchases)          |
| `reservations`                                  | [Reservations](/pos/integration/tables)                              |
| `promotions`                                    | [Promotions and vouchers](/pos/integration/promotions)               |

Each list has its own cursor. A first read that is empty still answers `has_more` `true`: ask once more.
