---
title: First call
description: From a key to your first five orders in five minutes, with curl, PHP, JavaScript and Python.
sidebar_position: 3
---

# First call

You need one `sak_…` key ([how to create it](/pos/integration/create-key)). Save it in your terminal:

```sh
export SEPETAK_KEY=sak_...
```

## 1. Check the key

```sh title="check-key.sh"
curl -s https://api.sepetak.com/merchant/v1/key \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

The answer tells you when the key expires, which rights are on, and which shops it can open:

```json
{
  "name": "ERP Gudang",
  "expires_at": "2027-12-20T12:44:49.598534Z",
  "rights": {
    "customer_contact": false,
    "cost": true,
    "finance": false,
    "staff": false,
    "write_stock": false,
    "write_products": false,
    "write_orders": false,
    "write_payments": false,
    "write_promotions": false,
    "write_expenses": false,
    "write_shop": false
  },
  "shops": [
    {
      "id": "29caaeac-2e3e-4746-a31b-d53805ecd31d",
      "slug": "bakery",
      "name": "Manis Bakes",
      "status": "active",
      "requests_per_minute": 240,
      "history_from": "2025-10-18T12:44:49.000000Z"
    }
  ]
}
```

Save `shops[].id`. All other addresses use it, and it never changes. If `status` is not `active`, it holds the code that all other addresses will answer for that shop.

## 2. Get five orders

### curl

```sh title="orders.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders?limit=5" \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

Set `SEPETAK_SHOP` to the shop ID from step 1.

### PHP

```php title="orders.php"
<?php
function get(string $path): array {
    $c = curl_init('https://api.sepetak.com/merchant/v1' . $path);
    curl_setopt_array($c, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . getenv('SEPETAK_KEY')],
    ]);
    $body = curl_exec($c);
    $status = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    if ($status !== 200) {
        throw new RuntimeException("$status $body");
    }
    return json_decode($body, true);
}

$shop = get('/key')['shops'][0]['id'];
foreach (get("/shops/$shop/orders?limit=5")['data'] as $o) {
    echo "{$o['number']}  {$o['status']}  {$o['total']}\n";
}
```

### JavaScript

Node.js 18 or later, no extra packages.

```js title="orders.mjs"
async function get(path) {
  const r = await fetch('https://api.sepetak.com/merchant/v1' + path, {
    headers: {Authorization: `Bearer ${process.env.SEPETAK_KEY}`},
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

const shop = (await get('/key')).shops[0].id;
for (const o of (await get(`/shops/${shop}/orders?limit=5`)).data) {
  console.log(o.number, o.status, o.total);
}
```

### Python

Needs `pip install requests`.

```python title="orders.py"
import os
import requests

def get(path):
    r = requests.get('https://api.sepetak.com/merchant/v1' + path, timeout=30,
                     headers={'Authorization': 'Bearer ' + os.environ['SEPETAK_KEY']})
    if r.status_code != 200:
        raise RuntimeError(f'{r.status_code} {r.text}')
    return r.json()

shop = get('/key')['shops'][0]['id']
for o in get(f'/shops/{shop}/orders?limit=5')['data']:
    print(o['number'], o['status'], o['total'])
```

## Not working?

| Answer                | Why                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `401 invalid_key`     | The key is wrong, expired or revoked. Also check the word `Bearer` and the single space after it. |
| `401 wrong_key_type`  | That is an AI assistant key (`spk_`). Create an API key.                                          |
| `403 browser_refused` | The call came from a web page. Move it to a server.                                               |
| `403 plan_required`   | The shop's plan does not include the API. The owner has to change the plan.                       |

## Data format

- Money is in whole rupiah: `79000` means Rp 79,000.
- Quantities use the product's selling unit and can be decimal: `1.25` with `unit` `kg` means 1.25 kg.
- Times are in UTC. Date-only fields, such as `sale_date`, use the outlet's local time.
- Fields are always there. `null` means empty, or that the key does not have the right.

Using more than one of our APIs? The differences are in [Conventions](/pos/conventions).

Next: [Copy sales](/pos/integration/sales).
