---
title: Panggilan pertama
description: Dari kunci ke lima pesanan pertama dalam lima menit, dengan curl, PHP, JavaScript, dan Python.
sidebar_position: 3
---

# Panggilan pertama

Anda perlu satu kunci `sak_…` ([cara membuatnya](/pos/integration/create-key)). Simpan di terminal:

```sh
export SEPETAK_KEY=sak_...
```

## 1. Cek kuncinya

```sh title="cek-kunci.sh"
curl -s https://api.sepetak.com/merchant/v1/key \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

Jawabannya menyebut kapan kunci berakhir, hak yang menyala, dan toko yang bisa dibuka:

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

Simpan `shops[].id`. Semua alamat lain memakainya, dan nilainya tidak pernah berubah. Kalau `status` bukan `active`, isinya adalah kode yang akan dijawab semua alamat lain untuk toko itu.

## 2. Ambil lima pesanan

### curl

```sh title="pesanan.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders?limit=5" \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

Isi `SEPETAK_SHOP` dengan ID toko dari langkah 1.

### PHP

```php title="pesanan.php"
<?php
function ambil(string $path): array {
    $c = curl_init('https://api.sepetak.com/merchant/v1' . $path);
    curl_setopt_array($c, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . getenv('SEPETAK_KEY')],
    ]);
    $isi = curl_exec($c);
    $status = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    if ($status !== 200) {
        throw new RuntimeException("$status $isi");
    }
    return json_decode($isi, true);
}

$toko = ambil('/key')['shops'][0]['id'];
foreach (ambil("/shops/$toko/orders?limit=5")['data'] as $p) {
    echo "{$p['number']}  {$p['status']}  {$p['total']}\n";
}
```

### JavaScript

Node.js 18 ke atas, tanpa paket tambahan.

```js title="pesanan.mjs"
async function ambil(path) {
  const r = await fetch('https://api.sepetak.com/merchant/v1' + path, {
    headers: {Authorization: `Bearer ${process.env.SEPETAK_KEY}`},
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}

const toko = (await ambil('/key')).shops[0].id;
for (const p of (await ambil(`/shops/${toko}/orders?limit=5`)).data) {
  console.log(p.number, p.status, p.total);
}
```

### Python

Perlu `pip install requests`.

```python title="pesanan.py"
import os
import requests

def ambil(path):
    r = requests.get('https://api.sepetak.com/merchant/v1' + path, timeout=30,
                     headers={'Authorization': 'Bearer ' + os.environ['SEPETAK_KEY']})
    if r.status_code != 200:
        raise RuntimeError(f'{r.status_code} {r.text}')
    return r.json()

toko = ambil('/key')['shops'][0]['id']
for p in ambil(f'/shops/{toko}/orders?limit=5')['data']:
    print(p['number'], p['status'], p['total'])
```

## Tidak berhasil?

| Jawaban               | Sebabnya                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `401 invalid_key`     | Kunci salah, sudah berakhir, atau dicabut. Periksa juga kata `Bearer` dan satu spasi setelahnya. |
| `401 wrong_key_type`  | Itu kunci asisten AI (`spk_`). Buat kunci API.                                                   |
| `403 browser_refused` | Panggilan datang dari halaman web. Pindahkan ke server.                                          |
| `403 plan_required`   | Paket toko belum termasuk API. Mulai paket Mula.                                                 |

## Bentuk data

- Uang adalah rupiah bulat: `79000` berarti Rp 79.000.
- Jumlah barang memakai satuan jual produk dan bisa desimal: `1.25` dengan `unit` `kg` berarti 1,25 kg.
- Waktu dalam UTC. Field yang hanya tanggal, seperti `sale_date`, memakai jam outlet.
- Field selalu ada. `null` berarti kosong, atau kunci tidak punya haknya.

Memakai lebih dari satu API kami? Bedanya ada di [Konvensi](/pos/conventions).

Berikutnya: [Salin penjualan](/pos/integration/sales).
