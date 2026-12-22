---
title: Batas
description: Semua batas API Toko Online dalam angka, dan cara memanggil dari server tanpa kehabisan jatah.
sidebar_position: 10
---

# Batas

Membaca katalog, config, dan pesanan lewat tokennya tidak dibatasi. Yang lain dihitung per alamat IP: alamat IPv4 lengkap, atau 64 bit pertama alamat IPv6. Batas per jam mulai lagi di awal jam, dan batas harian jam 07.00 WIB.

| Panggilan                                                                        | Batas                                                                                                                                         |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /checkout/draft`                                                           | 120 per jam di tiap toko                                                                                                                      |
| Kode voucher yang salah                                                          | 30 per jam di tiap toko. Setelah itu draft tetap jalan dan `voucher.reason` berisi `too_many_attempts`                                        |
| `POST /checkout/otp/send`, `POST /orders/lookup/otp/send`                        | 60 per jam di semua toko, dan 10 per hari ke satu kontak. Di tiap toko, 250 per hari untuk checkout dan 100 per hari untuk mencari pesanan    |
| `POST /shipping/destinations`                                                    | 600 per jam                                                                                                                                   |
| `POST /shipping/destinations/resolve`                                            | 20 per jam                                                                                                                                    |
| `POST /shipping/rates`                                                           | 600 per jam. Tujuan atau berat baru: 60 per jam, dan di tiap toko 30 per hari atau sepersepuluh kuota bulanan paketnya, mana yang lebih besar |
| `GET /map/place`                                                                 | 30 per menit                                                                                                                                  |
| `POST /orders/track/{token}/payment`, `POST /orders/track/{token}/payment/claim` | Masing-masing 150 per jam, dan 5 per jam untuk tiap pesanan                                                                                   |

Lewat batas, jawabannya `429 rate_limited` dengan `Retry-After` dalam detik. Tunggu selama itu. Hanya `/shipping/rates` yang menjawab `503 rates_unavailable`.

Satu keranjang paling banyak 200 baris berbeda, satu halaman produk paling banyak 60, dan satu permintaan paling besar 1 MB.

## Kode untuk pembeli

Satu kode berlaku lima menit dan bisa dicoba lima kali. Satu kontak mendapat paling banyak lima kode per jam dan sepuluh per hari. Kirim ulang harus menunggu 60 detik, lalu 5 menit, lalu 30 menit. Ambil hitungan mundurnya dari `Retry-After`.

## Cek ongkir

Ongkir otomatis memakai kuota bulanan toko, menurut paketnya, dan bisa ditambah. Tujuan, berat, dan kurir yang sama dalam enam jam terakhir tidak memakai kuota lagi. Kuotanya habis? Jawabannya `409 rate_checks_exhausted`: tampilkan `message`, dan jangan mengulang.

## Kalau server Anda yang memanggil

Semua pembeli lalu terhitung sebagai satu alamat. Bagi tugasnya:

- **Server Anda:** katalog dan config, dan simpan sementara hasilnya.
- **Browser pembeli:** ongkir, checkout, dan kode, dari domain yang terpasang. Tiap pembeli mendapat jatahnya sendiri.

Alamat pembeli yang Anda kirim lewat header tidak kami baca.

## Link untuk pembeli

Link di email selalu ke **domain utama** toko:

| Dari                                    | Membuka               |
| --------------------------------------- | --------------------- |
| Email konfirmasi, dan `track_url`       | `/track/{token}`      |
| Email perubahan status                  | `/lacak`              |
| Pembeli kembali dari halaman pembayaran | `/lacak`, tanpa token |

Supaya pembeli tetap di situs Anda, jadikan domain Anda yang utama dan sediakan kedua halaman itu. `/track/{token}` memakai `GET /orders/track/{token}`. `/lacak` memakai `track_token` yang Anda simpan di browser, atau pencarian pesanan dengan kode.

Perubahan paket toko berlaku di API dalam satu menit.
