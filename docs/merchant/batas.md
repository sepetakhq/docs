---
title: Batas
description: Permintaan per menit menurut paket, jumlah bersamaan, waktu, dan ukuran halaman API toko.
sidebar_position: 31
---

# Batas

## Permintaan per menit

Dihitung per toko, semua kuncinya digabung:

| Paket  | Permintaan per menit |
| ------ | -------------------: |
| Mula   |                  120 |
| Tumbuh |                  240 |
| Skala  |                  600 |

Gratis belum termasuk API toko. `GET /key` punya batas sendiri, 30 per menit untuk tiap kunci, dan menyebut batas toko di `requests_per_minute`.

Setiap jawaban menyebut sisa jatahnya:

| Header                  | Isi                              |
| ----------------------- | -------------------------------- |
| `X-RateLimit-Limit`     | Jatah per menit                  |
| `X-RateLimit-Remaining` | Sisanya di menit ini             |
| `X-RateLimit-Reset`     | Detik sampai jatahnya penuh lagi |
| `Retry-After`           | Detik menunggu, hanya pada `429` |

Mengecek satu daftar tiap menit hanya memakai satu permintaan. Menyalin 10.000 pesanan lama perlu 50.

## Batas lain

| Apa                                   |                  Angka |
| ------------------------------------- | ---------------------: |
| Permintaan bersamaan per akun pemilik |                      2 |
| Waktu per permintaan                  |               20 detik |
| Ukuran permintaan                     |                   1 MB |
| Nilai di dalam satu permintaan        |                  5.000 |
| Baris per halaman, pesanan            | 100, paling banyak 200 |
| Baris per halaman, produk dan stok    | 100, paling banyak 100 |
| Rentang satu laporan                  |               366 hari |
| Kunci aktif per akun                  |                     20 |
| Toko per kunci                        |                    100 |
| Kunci salah dari satu alamat IP       |  300 berbeda per menit |

<!-- part:stock|products -->

### Stok, harga, dan produk

| Apa                                 |                  Angka |
| ----------------------------------- | ---------------------: |
| Baris per panggilan stok atau harga |                    100 |
| Baris per halaman, pergerakan stok  | 100, paling banyak 500 |
| Umur `counted_at`                   |                 24 jam |
| Karakter `Idempotency-Key`          |                    100 |
| Varian per produk                   |                    100 |
| Ukuran foto                         |                  10 MB |
| Nama produk                         |           255 karakter |
| Deskripsi produk                    |        10.000 karakter |
| Nama kategori                       |            60 karakter |
| Keterangan foto (`alt`)             |           300 karakter |

<!-- /part -->

<!-- part:orders|create -->

### Pesanan

| Apa                                   |                Angka |
| ------------------------------------- | -------------------: |
| Baris per pesanan                     |                   50 |
| Jumlah per barang                     |                   99 |
| Pesanan buatan API yang belum dibayar |         200 per toko |
| Pesanan baru                          | 300 per jam per toko |
| Email koreksi resi                    |        3 per pesanan |

<!-- /part -->

<!-- part:webhook -->

### Webhook

| Apa                             |                  Angka |
| ------------------------------- | ---------------------: |
| Alamat per toko                 |                      3 |
| Waktu menjawab                  |               10 detik |
| ID per kabar                    |                    100 |
| Jeda antar-kabar ke satu alamat | paling sedikit 5 detik |

<!-- /part -->

### Batas yang tercapai

Saat `429`, `details.scope` menyebut batas yang tercapai:

| `scope` | Batasnya                                                                           |
| ------- | ---------------------------------------------------------------------------------- |
| `shop`  | Jatah per menit toko                                                               |
| `key`   | Jatah `GET /key`, juga dipakai oleh panggilan yang ditolak sebelum tokonya terbuka |
| `busy`  | Terlalu banyak permintaan bersamaan. Panggil satu per satu                         |
| `ip`    | Terlalu banyak kunci salah dari alamat itu                                         |

<!-- part:create -->

Membuat pesanan punya satu lagi: `orders_hour`, 300 pesanan baru per jam.

<!-- /part -->

## Riwayat

Pembacaan pertama dimulai dari `history_from`, sesuai riwayat paket toko. Setelah itu tidak ada yang ditahan: perubahan pada pesanan lama tetap dikirim.

Perlu lebih dari ini? [Ceritakan kebutuhannya](/merchant/bantuan).
