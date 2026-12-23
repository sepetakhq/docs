---
title: Webhook
description: Sepetak memberi tahu sistem Anda begitu pesanan, produk, atau stok berubah. Isinya hanya ID, ditandatangani dengan Standard Webhooks.
sidebar_position: 11
---

# Webhook

Sepetak memberi tahu sistem Anda begitu ada yang berubah, jadi Anda tidak perlu bertanya tiap menit. Isinya hanya ID. Datanya tetap dibaca lewat API dengan kunci Anda.

**Cursor Anda yang membuat salinan lengkap, bukan webhook.** Anggap webhook sebagai bel: begitu berbunyi, jalankan [sinkronisasi](/pos/integration/sales). Jalankan juga sekali sehari tanpa bel.

## Pasang

1. Pemilik toko membuka **Pengaturan › Domain & API › Kabari sistem lain (webhook)** dan menambah alamat Anda, paling banyak 3 per toko.
2. Pilih kabarnya: **Pesanan**, **Produk**, atau **Stok**.
3. Salin kuncinya (`whsec_…`). Hanya tampil sekali.
4. Setelah terpasang, ketuk **Kirim tes**.

Alamatnya harus `https://` di port 443, dengan nama domain dan sertifikat yang sah. Kami tidak menjanjikan alamat IP pengirim yang tetap: periksa tanda tangannya.

## Isinya

| `type`             | Isi `data`                            | Lalu baca                    |
| ------------------ | ------------------------------------- | ---------------------------- |
| `orders.changed`   | `shop_id`, `orders: [{id}]`           | `GET /shops/{shop}/orders`   |
| `products.changed` | `shop_id`, `products: [{id}]`         | `GET /shops/{shop}/products` |
| `stock.changed`    | `shop_id`, `stock: [{id}]`, ID produk | `GET /shops/{shop}/stock`    |
| `test`             | `shop_id`                             | Tidak perlu, cukup jawab 2xx |

Satu kabar memuat paling banyak 100 ID. Beberapa perubahan pada satu pesanan digabung.

Pesanan dikabarkan juga saat dapur mengerjakannya, dan produk juga saat resepnya berubah. Yang Anda ubah sendiri lewat API ikut dikabarkan.

Pelanggan, reservasi, transfer, promosi, pengeluaran, shift, dan Saldo **tidak punya webhook**. Baca daftarnya dengan [cursor](/pos/integration/sales#daftar-lain-dengan-cara-yang-sama), misalnya tiap beberapa menit.

## Penerima

Tanda tangannya mengikuti [Standard Webhooks](https://www.standardwebhooks.com), jadi pustakanya bisa langsung dipakai. Tanpa pustaka:

### PHP

```php title="webhook.php"
<?php
function sah(string $kunci, string $id, string $waktu, string $isi, string $tanda, int $sekarang): bool {
    if (abs($sekarang - (int) $waktu) > 300) return false;       // lebih dari 5 menit: tolak
    $rahasia = base64_decode(substr($kunci, strlen('whsec_')));
    $harus = 'v1,' . base64_encode(hash_hmac('sha256', "$id.$waktu.$isi", $rahasia, true));
    foreach (explode(' ', $tanda) as $t) {                       // bisa dua selama ganti kunci
        if (hash_equals($harus, $t)) return true;
    }
    return false;
}

if (PHP_SAPI !== 'cli') {
    $isi = file_get_contents('php://input');                     // isi mentah, jangan diubah dulu
    $ok = sah(getenv('SEPETAK_WEBHOOK_SECRET'), $_SERVER['HTTP_WEBHOOK_ID'] ?? '',
        $_SERVER['HTTP_WEBHOOK_TIMESTAMP'] ?? '', $isi, $_SERVER['HTTP_WEBHOOK_SIGNATURE'] ?? '', time());
    if ($ok) file_put_contents('perlu-sinkron', json_decode($isi, true)['type']);   // dibaca cron
    http_response_code($ok ? 204 : 401);
}
```

### Node.js

```js title="webhook.mjs"
import {createHmac, timingSafeEqual} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {createServer} from 'node:http';

export function sah(kunci, id, waktu, isi, tanda, sekarang) {
  if (!(Math.abs(sekarang - Number(waktu)) <= 300)) return false; // lebih dari 5 menit: tolak
  const rahasia = Buffer.from(kunci.slice('whsec_'.length), 'base64');
  const harus = Buffer.from(
    'v1,' + createHmac('sha256', rahasia).update(`${id}.${waktu}.${isi}`).digest('base64'),
  );
  // Bisa dua tanda tangan selama ganti kunci.
  return tanda.split(' ').some((t) => t.length === harus.length && timingSafeEqual(Buffer.from(t), harus));
}

if (process.env.PORT) {
  createServer(async (req, res) => {
    const potongan = [];
    for await (const p of req) potongan.push(p);
    const isi = Buffer.concat(potongan).toString(); // isi mentah, jangan diubah dulu
    const h = (nama) => req.headers[`webhook-${nama}`] ?? '';
    const ok = sah(
      process.env.SEPETAK_WEBHOOK_SECRET,
      h('id'),
      h('timestamp'),
      isi,
      h('signature'),
      Date.now() / 1000,
    );
    if (ok) writeFileSync('perlu-sinkron', JSON.parse(isi).type); // dibaca program sinkron
    res.writeHead(ok ? 204 : 401).end();
  }).listen(Number(process.env.PORT));
}
```

Keduanya hanya memeriksa, mencatat, lalu menjawab. Sinkronisasinya berjalan terpisah, supaya jawabannya cepat.

### Cek kode Anda

| Bagian              | Nilai                                                |
| ------------------- | ---------------------------------------------------- |
| Kunci               | `whsec_AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=` |
| `webhook-id`        | `msg_5b0c6c1e-8f0b-4f0e-a7b1-0a2f6a0f9a11`           |
| `webhook-timestamp` | `1797754531`                                         |
| Hasil               | `v1,NHgLpNzY9fO06eSwJu++jItq2Dl6i21yC00vpFVG0/M=`    |

Isi mentahnya satu baris:

```text
{"type":"orders.changed","timestamp":"2026-12-20T08:15:30Z","data":{"shop_id":"6f1c0c0e-6d0f-4a53-9d7e-0a4c2f7f1a10","orders":[{"id":"0b8f7a52-2f0e-4b7e-9a55-0e6a1b1f3c77"}]}}
```

## Aturan

- Jawab 2xx dalam 10 detik. Isi jawaban tidak dibaca, dan redirect tidak diikuti.
- Kabar yang sama bisa datang dua kali, dengan `webhook-id` yang sama. Urutannya tidak berarti apa-apa.
- Tidak dijawab? Kami coba lagi setelah 30 detik, 2, 10, dan 30 menit, 1 dan 2 jam, lalu tiap 4 jam. `Retry-After` pada `429` dan `503` diikuti.
- Gagal 24 jam: pemilik toko mendapat email. Gagal 72 jam: alamatnya dijeda. Jawaban `410` menjeda saat itu juga.
- Diaktifkan lagi setelah dijeda, kabar lanjut dari yang terakhir Anda jawab.
- **Ganti kunci**: kunci lama masih berlaku 24 jam.
- Habis hari ini yang berakhir dan stok harian yang berganti hari tidak dikabari, karena yang mengubahnya hanya jam.
