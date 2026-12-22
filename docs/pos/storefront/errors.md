---
title: Kesalahan
description: Semua kode kesalahan API Toko Online dan yang harus dilakukan untuk tiap kode.
sidebar_position: 9
---

# Kesalahan

Bentuknya selalu sama. Program Anda memeriksa status dan `code`, jangan `message`.

```json
{
  "error": {
    "code": "unsupported_api_version",
    "message": "Versi aplikasi ini sudah tidak didukung. Muat ulang halaman ya.",
    "details": {
      "requested": "2030-01-01",
      "supported": ["2026-09-05", "2026-09-09", "2026-10-20"],
      "latest": "2026-10-20"
    }
  }
}
```

`message` ditulis untuk pembeli dan aman ditampilkan. Satu-satunya yang berbahasa Inggris adalah `413`, saat isinya lebih dari 1 MB.

`unavailable` punya dua arti: `409` soal stok, `503` soal gangguan. Periksa juga statusnya.

## Checkout dan pesanan

| Status dan kode                          | Saat                          | Yang harus dilakukan                                                                                                     |
| ---------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `400 bad_request`                        | Semua `POST`                  | Isinya kurang atau salah. Tampilkan `message` di dekat formulirnya.                                                      |
| `400 bad_request`                        | Verifikasi kode               | Kodenya salah, sudah lewat, atau terlalu sering dicoba. Jawabannya sama untuk ketiganya: tampilkan ditolak.              |
| `400 otp_required`                       | Verifikasi                    | Perlu kode. Panggil `/checkout/otp/send` dulu.                                                                           |
| `409 draft_expired`                      | Kirim kode, verifikasi        | Draft lebih dari 30 menit. Buat lagi.                                                                                    |
| `409 draft_consumed`, `409 order_exists` | Kirim kode, verifikasi        | Pesanannya sudah ada. Jangan kirim lagi.                                                                                 |
| `409 insufficient_stock`                 | Draft                         | Bahan produk ini tidak cukup untuk sebanyak itu. Tampilkan `message`; sisanya disebut di sana.                           |
| `409 unavailable`                        | Draft, verifikasi             | Stok berubah. Kembalikan pembeli ke keranjang.                                                                           |
| `422 qty_step`                           | Draft                         | Jumlahnya di bawah `qty_min`, bukan kelipatan `qty_step`, atau lebih dari 99 kg, liter, atau meter. Tampilkan `message`. |
| `422 unit_needs_update`                  | Draft                         | Situs memakai versi sebelum `2026-10-20` untuk barang per kg. Pakai `2026-10-20`.                                        |
| `409 voucher_limit`                      | Kirim kode, verifikasi        | Voucher habis, untuk semua atau untuk pembeli ini. Buat draft lagi tanpa voucher.                                        |
| `409 store_closed`                       | Draft, kirim kode, verifikasi | Toko libur. Tampilkan `message`; hari bukanya disebut kalau ada.                                                         |
| `409 conflict` dengan `Retry-After`      | Verifikasi                    | `Idempotency-Key` yang sama masih diproses. Ulangi setelah waktunya.                                                     |
| `422 unprocessable`                      | Verifikasi                    | `Idempotency-Key` itu sudah dipakai untuk isi lain. Pakai yang baru.                                                     |
| `429 rate_limited` dengan `Retry-After`  | Draft, kirim kode             | Terlalu sering. Ambil hitungan mundur dari `Retry-After` ([Batas](/pos/storefront/limits)).                              |
| `503 unavailable`                        | Kirim kode                    | Kodenya gagal terkirim. Tawarkan mencoba lagi.                                                                           |

## Pengiriman

| Status dan kode                            | Saat                                 | Yang harus dilakukan                                                                             |
| ------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `404 not_found`                            | Semua `/shipping/*`                  | Toko memakai ongkir tetap. Kirim `courier_code` ([Pengiriman](/pos/storefront/shipping)).        |
| `409 destination_unserved`                 | Memastikan tempat                    | Tidak ada kurir ke sana. Tawarkan `details.alternatives`.                                        |
| `409 location_needed`                      | Menghitung ongkir                    | Toko hanya memakai GoSend/Grab. Minta titik peta pembeli, lalu kirim `destination_point`.        |
| `409 no_routes`                            | Memastikan tempat, menghitung ongkir | Tidak ada kurir untuk tujuan itu. Tampilkan `message`.                                           |
| `409 shipping_unavailable`                 | Menghitung ongkir                    | Ongkir keranjang ini tidak bisa dihitung. Tampilkan `message`, jangan mengulang.                 |
| `409 rate_checks_exhausted`                | Menghitung ongkir                    | Kuota bulanan toko habis. Tampilkan `message`, jangan mengulang.                                 |
| `409 quote_expired`                        | Draft                                | Ongkirnya lebih dari enam jam, atau berat keranjang berubah. Hitung lagi.                        |
| `503 rates_unavailable`, `503 unavailable` | Memastikan tempat, menghitung ongkir | Gangguan sebentar, atau terlalu sering ([Batas](/pos/storefront/limits)). Tawarkan mencoba lagi. |

## Pembayaran

| Status dan kode                                                                  | Saat               | Yang harus dilakukan                                                               |
| -------------------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------- |
| `409 payment_already_made`, `409 order_not_payable`, `409 payment_window_closed` | Membuka pembayaran | Pesanannya sudah berubah. Ambil lagi `/orders/track/{token}`.                      |
| `409 payment_in_progress`                                                        | Membuka pembayaran | Masih disiapkan. Tunggu, lalu ambil lagi.                                          |
| `409 method_unavailable`, `409 payment_window_closing`                           | Membuka pembayaran | Tidak bisa dibuka lagi. Tampilkan `message`; pembeli menghubungi toko.             |
| `422 unprocessable`                                                              | Membuka pembayaran | Totalnya di luar batas cara bayar itu. Tampilkan `message`.                        |
| `422 payment_refused`                                                            | Membuka pembayaran | Ditolak penyedia pembayaran. Tampilkan `message`, jangan mengulang.                |
| `503 unavailable`                                                                | Membuka pembayaran | Penyedia pembayaran sedang gangguan. Tawarkan mencoba lagi.                        |
| `409 conflict`                                                                   | "Saya sudah bayar" | Bukan transfer manual, atau tidak lagi menunggu pembayaran. Ambil lagi pesanannya. |

## Akses dan lainnya

| Status dan kode               | Yang harus dilakukan                                                          |
| ----------------------------- | ----------------------------------------------------------------------------- |
| `403 forbidden`               | Domain Anda terpasang di toko lain ([Akses](/pos/storefront/access)).         |
| `403 plan_limit`              | Akses API Integrasi ini dibatasi. Pemilik toko menghubungi kami.              |
| `400 unsupported_api_version` | Tanggal versinya tidak ada. `details.supported` menyebut yang bisa dipakai.   |
| `404 not_found`               | Toko, produk, halaman, atau pesanan itu tidak ada.                            |
| `404 storefront_off`          | Toko ini belum membuka toko online. Tampilkan `message`.                      |
| `413 error`                   | Isinya lebih dari 1 MB. `message` berbahasa Inggris.                          |
| `429 rate_limited`            | Terlalu sering. Tunggu `Retry-After` detik ([Batas](/pos/storefront/limits)). |
| `500 internal`                | Kesalahan kami. Tampilkan `message`, ulangi nanti.                            |
| `503 unavailable`             | Toko sedang dijeda, atau ada gangguan.                                        |
