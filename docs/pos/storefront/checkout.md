---
title: Checkout
description: Dari keranjang ke pesanan dalam tiga panggilan, dengan kode untuk pembeli dan track_token yang hanya datang sekali.
sidebar_position: 6
---

# Checkout

Tiga panggilan, lalu pembeli membayar:

| Panggilan                      | Yang terjadi                      | Simpan dari jawabannya                         |
| ------------------------------ | --------------------------------- | ---------------------------------------------- |
| 1. `POST /checkout/draft`      | Server menghitung harga keranjang | `draft_id`, `total`, `otp_required`            |
| 2. `POST /checkout/otp/send`   | Kode dikirim ke pembeli           | `channel`, `masked`, `expires_in_seconds`      |
| 3. `POST /checkout/otp/verify` | Kode diperiksa, pesanan dibuat    | `order`, `payment`, `track_token`, `track_url` |

Setelahnya, `GET /orders/track/{token}` memberi status pesanan dan cara membayarnya.

**Harga tidak pernah dikirim dari situs Anda.** Keranjang hanya berisi `product_id`, `variant_id`, dan `qty`; server yang menghitung.

## 1. Buat draft

```json
{
  "customer_name": "Budi",
  "contact": "budi@example.com",
  "phone": "08…",
  "address": "Jl. Melati 3",
  "city": "Bandung",
  "courier_code": "jne",
  "payment_method": "QRIS",
  "items": [{"product_id": "…", "qty": 2}]
}
```

- Pengiriman: `courier_code` di mode `flat`, atau `shipping_quote_id` di mode `live` ([Pengiriman](/pos/storefront/shipping)).
- Draft berlaku 30 menit, sampai `expires_at`. Setelah itu jawabannya `409 draft_expired`: buat lagi.
- `409 quote_expired` berarti ongkirnya sudah lebih dari enam jam, atau berat keranjang berubah. Hitung ongkir lagi, lalu buat draft lagi.

### Yang ditampilkan ke pembeli

Pakai angka dari draft, jangan menghitung sendiri: `subtotal`, `discount_total`, `shipping_cost`, `shipping_discount`, `payment_fee`, `unique_code`, dan `total`. Sembunyikan yang bernilai 0.

`preorder_lead_days` lebih dari 0? Beri tahu pembeli lamanya sebelum membayar. Pesanan dikirim sekaligus, jadi yang dipakai adalah yang paling lama.

### Voucher

Kirim kodenya sebagai `voucher_code` di draft. Voucher yang tidak berlaku tidak menggagalkan draft. Baca `voucher.applied`, dan tampilkan `voucher.message` kalau `false`. `voucher.reason` menyebut sebabnya, misalnya `limit_reached`, `buyer_limit_reached`, `requirements_not_met`, atau `instore_only`.

Voucher bisa habis setelah draft dibuat, dan batas per pembeli baru diketahui saat verifikasi. Jawabannya `409 voucher_limit`: buat draft lagi tanpa kodenya.

## 2. Kirim kode

- Kirim hanya saat pembeli memintanya, misalnya lewat tombol.
- Hari ini kodenya lewat email. Baca `channel`, jangan menganggap selalu email.
- Kode ditolak? Tampilkan bahwa kodenya ditolak. Server tidak menyebut sebabnya.
- Dari halaman web di domain Anda, `otp_required` selalu `true`.

## 3. Buat pesanan

Kirim `draft_id` dan `code`, dengan header `Idempotency-Key`. Jawaban hilang? Kirim lagi isi yang sama dengan nomor yang sama, dan Anda mendapat jawaban yang pertama, dengan header `Idempotent-Replay: true`. Pesanannya tetap satu.

**`track_token` hanya datang sekali.** Simpan di browser pembeli. Yang kembali dari halaman pembayaran mendarat di `/lacak` tanpa token.

Berikutnya, tampilkan [pembayarannya](/pos/storefront/payments).

## Setelah pesanan dibuat

- Tampilkan `order.timeline` dan `order.status_label` apa adanya. Toko, pembayaran, atau sistem bisa mengubah status kapan saja.
- Sejak versi `2026-10-20`, `order.fulfilment` menyebut cara barang sampai: `ship` dikirim, `pickup` diambil di toko (hanya kurir berkode `pickup`; kode lain terbaca `ship`), `dine_in` di meja, `takeaway` dibungkus, atau `now` langsung diserahkan. Anggap nilai lain sebagai `now`.
- Sejak versi yang sama, `points_used`, `points_discount`, dan `points_earned` adalah poin pelanggan. Tampilkan saja; poin tidak bisa dipakai lewat API ini.
- Pembeli kehilangan linknya? `POST /orders/lookup/otp/send`, lalu `/orders/lookup/otp/verify`, menampilkan 20 pesanan terakhirnya. Daftar itu tidak berisi `track_token`, jadi untuk membuka satu pesanan pembeli memakai link di email konfirmasinya.

## Toko sedang libur

Katalog tetap bisa dibuka, dan `/storefront/config` tidak menyebut liburnya. Draft, kirim kode, dan verifikasi dijawab `409 store_closed`; tampilkan `message`, yang menyebut hari bukanya kalau toko mengisinya. Pesanan yang sudah ada tetap bisa dilacak dan dibayar.
