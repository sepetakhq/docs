---
title: Webhooks
description: Sepetak tells your system as soon as an order, product or stock changes. It holds only IDs, signed with Standard Webhooks.
sidebar_position: 11
---

# Webhooks

Sepetak tells your system as soon as something changes, so you do not have to ask every minute. The notice holds only IDs. You still read the data through the API with your key.

**Your cursor makes the copy complete, not the webhook.** Think of the webhook as a bell: when it rings, run your [sync](/pos/integration/sales). Also run it once a day without the bell.

## Set up

1. The shop owner opens **Pengaturan › Domain & API › Kabari sistem lain (webhook)** (Settings › Domain & API › Notify another system) and adds your address, at most 3 per shop.
2. Choose the notices: **Pesanan** (Orders), **Produk** (Products) or **Stok** (Stock).
3. Copy the key (`whsec_…`). It is shown only once.
4. When your receiver is in place, tap **Kirim tes** (Send test).

The address must be `https://` on port 443, with a domain name and a valid certificate. We do not promise a fixed sender IP address: check the signature.

## What it holds

| `type`             | What `data` holds                      | Then read                    |
| ------------------ | -------------------------------------- | ---------------------------- |
| `orders.changed`   | `shop_id`, `orders: [{id}]`            | `GET /shops/{shop}/orders`   |
| `products.changed` | `shop_id`, `products: [{id}]`          | `GET /shops/{shop}/products` |
| `stock.changed`    | `shop_id`, `stock: [{id}]`, product ID | `GET /shops/{shop}/stock`    |
| `test`             | `shop_id`                              | Nothing, just answer 2xx     |

One notice holds at most 100 IDs. Several changes to one order are combined.

You also get a notice for an order when the kitchen works on it, and for a product when its recipe changes. Changes you make yourself through the API send a notice too.

Customers, reservations, transfers, promotions, expenses, shifts and Saldo (the balance held by Sepetak) **have no webhook**. Read their lists with a [cursor](/pos/integration/sales#other-lists-the-same-way), for example every few minutes.

## Receiver

The signature follows [Standard Webhooks](https://www.standardwebhooks.com), so you can use its libraries directly. Without a library:

### PHP

```php title="webhook.php"
<?php
function valid(string $key, string $id, string $time, string $body, string $signature, int $now): bool {
    if (abs($now - (int) $time) > 300) return false;             // more than 5 minutes: refuse
    $secret = base64_decode(substr($key, strlen('whsec_')));
    $want = 'v1,' . base64_encode(hash_hmac('sha256', "$id.$time.$body", $secret, true));
    foreach (explode(' ', $signature) as $s) {                   // can be two while the key changes
        if (hash_equals($want, $s)) return true;
    }
    return false;
}

if (PHP_SAPI !== 'cli') {
    $body = file_get_contents('php://input');                    // the raw body, do not change it first
    $ok = valid(getenv('SEPETAK_WEBHOOK_SECRET'), $_SERVER['HTTP_WEBHOOK_ID'] ?? '',
        $_SERVER['HTTP_WEBHOOK_TIMESTAMP'] ?? '', $body, $_SERVER['HTTP_WEBHOOK_SIGNATURE'] ?? '', time());
    if ($ok) file_put_contents('needs-sync', json_decode($body, true)['type']);     // read by cron
    http_response_code($ok ? 204 : 401);
}
```

### Node.js

```js title="webhook.mjs"
import {createHmac, timingSafeEqual} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {createServer} from 'node:http';

export function valid(key, id, time, body, signature, now) {
  if (!(Math.abs(now - Number(time)) <= 300)) return false; // more than 5 minutes: refuse
  const secret = Buffer.from(key.slice('whsec_'.length), 'base64');
  const want = Buffer.from(
    'v1,' + createHmac('sha256', secret).update(`${id}.${time}.${body}`).digest('base64'),
  );
  // There can be two signatures while the key changes.
  return signature.split(' ').some((s) => s.length === want.length && timingSafeEqual(Buffer.from(s), want));
}

if (process.env.PORT) {
  createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks).toString(); // the raw body, do not change it first
    const h = (name) => req.headers[`webhook-${name}`] ?? '';
    const ok = valid(
      process.env.SEPETAK_WEBHOOK_SECRET,
      h('id'),
      h('timestamp'),
      body,
      h('signature'),
      Date.now() / 1000,
    );
    if (ok) writeFileSync('needs-sync', JSON.parse(body).type); // read by the sync program
    res.writeHead(ok ? 204 : 401).end();
  }).listen(Number(process.env.PORT));
}
```

Both only check, make a note, then answer. The sync runs separately, so the answer is fast.

### Check your code

| Part                | Value                                                |
| ------------------- | ---------------------------------------------------- |
| Key                 | `whsec_AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=` |
| `webhook-id`        | `msg_5b0c6c1e-8f0b-4f0e-a7b1-0a2f6a0f9a11`           |
| `webhook-timestamp` | `1797754531`                                         |
| Result              | `v1,NHgLpNzY9fO06eSwJu++jItq2Dl6i21yC00vpFVG0/M=`    |

The raw body is one line:

```text
{"type":"orders.changed","timestamp":"2026-12-20T08:15:30Z","data":{"shop_id":"6f1c0c0e-6d0f-4a53-9d7e-0a4c2f7f1a10","orders":[{"id":"0b8f7a52-2f0e-4b7e-9a55-0e6a1b1f3c77"}]}}
```

## Rules

- Answer 2xx within 10 seconds. The body of the answer is not read, and redirects are not followed.
- The same notice can arrive twice, with the same `webhook-id`. The order they arrive in means nothing.
- No answer? We try again after 30 seconds, 2, 10 and 30 minutes, 1 and 2 hours, then every 4 hours. `Retry-After` on `429` and `503` is followed.
- Failing for 24 hours: the shop owner gets an email. Failing for 72 hours: the address is paused. A `410` answer pauses it at once.
- When it is turned on again after a pause, notices continue from the last one you answered.
- **Ganti kunci** (Change key): the old key still works for 24 hours.
- A "sold out today" that ends and daily stock that moves to a new day send no notice, because only the clock changed them.
