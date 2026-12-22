---
title: Batas
description: Permintaan per menit menurut paket, jumlah bersamaan, waktu, dan ukuran halaman API Integrasi.
sidebar_position: 51
---

# Batas

## Permintaan per menit

Dihitung per toko, semua kuncinya digabung:

| Paket  | Permintaan per menit |
| ------ | -------------------: |
| Gratis |                   30 |
| Mula   |                  120 |
| Tumbuh |                  240 |
| Skala  |                  600 |

Perlu lebih? [Naikkan paketnya](https://sepetak.com/harga), kuncinya tetap sama. `GET /key` punya batas sendiri, 30 per menit untuk tiap kunci, dan menyebut batas toko di `requests_per_minute`.

Setiap jawaban menyebut sisa jatahnya:

| Header                  | Isi                              |
| ----------------------- | -------------------------------- |
| `X-RateLimit-Limit`     | Jatah per menit                  |
| `X-RateLimit-Remaining` | Sisanya di menit ini             |
| `X-RateLimit-Reset`     | Detik sampai jatahnya penuh lagi |
| `Retry-After`           | Detik menunggu, hanya pada `429` |

Mengecek satu daftar tiap menit hanya memakai satu permintaan. Menyalin 10.000 pesanan lama perlu 50.

## Batas lain

| Apa                                     |                  Angka |
| --------------------------------------- | ---------------------: |
| Permintaan bersamaan per akun pemilik   |                      2 |
| Waktu per permintaan                    |               20 detik |
| Ukuran permintaan                       |                   1 MB |
| Nilai di dalam satu permintaan          |                  5.000 |
| Baris per halaman, pesanan              | 100, paling banyak 200 |
| Baris per halaman, daftar lain          | 100, paling banyak 200 |
| Baris per halaman, produk dan stok      | 100, paling banyak 100 |
| Rentang satu laporan                    |               366 hari |
| Rentang absensi dan jadwal              |                31 hari |
| Baris absensi atau jadwal per panggilan |                 10.000 |
| Baris laporan produk dan koreksi        |                  5.000 |
| Kunci aktif per akun                    |                     20 |
| Toko per kunci                          |                    100 |
| Kunci salah dari satu alamat IP         |  300 berbeda per menit |

### Stok, harga, dan produk

| Apa                                               |                  Angka |
| ------------------------------------------------- | ---------------------: |
| Baris per panggilan stok atau harga               |                    100 |
| Baris per transfer, produksi, atau habis hari ini |                    100 |
| Baris per halaman, pergerakan stok                | 100, paling banyak 500 |
| Umur `counted_at`                                 |                 24 jam |
| Karakter `Idempotency-Key`                        |                    100 |
| Varian per produk                                 |                    100 |
| Ukuran foto                                       |                  10 MB |
| Foto dari link                                    |   120 per jam per toko |
| Grup pilihan tambahan per produk                  |                      6 |
| Pilihan per grup                                  |                     12 |
| Baris resep, untuk semua varian                   |                     30 |
| Nama produk                                       |           255 karakter |
| Deskripsi produk                                  |        10.000 karakter |
| Nama kategori                                     |            60 karakter |
| Keterangan foto (`alt`)                           |           300 karakter |

### Pesanan

| Apa                                        |                  Angka |
| ------------------------------------------ | ---------------------: |
| Baris per pesanan                          |                     50 |
| Jumlah per barang, kecuali `pay_by` `paid` |                     99 |
| Pesanan buatan API yang belum dibayar      |           200 per toko |
| Pesanan baru                               | 300 per jam per outlet |
| Umur `paid_at`                             |                 8 hari |
| Reservasi baru                             |   300 per jam per toko |
| Kode voucher yang salah                    |   500 per jam per toko |
| Email koreksi resi                         |          3 per pesanan |

### Promosi, poin, dan pengeluaran

| Apa                                       |        Angka |
| ----------------------------------------- | -----------: |
| Promosi dan voucher yang belum diarsipkan | 200 per toko |
| Poin per panggilan                        |       10.000 |
| Riwayat poin per halaman                  |           50 |
| Pengumuman                                | 120 karakter |

### Webhook

| Apa                             |                  Angka |
| ------------------------------- | ---------------------: |
| Alamat per toko                 |                      3 |
| Waktu menjawab                  |               10 detik |
| ID per kabar                    |                    100 |
| Jeda antar-kabar ke satu alamat | paling sedikit 5 detik |

### Batas yang tercapai

Saat `429`, `details.scope` menyebut batas yang tercapai:

| `scope` | Batasnya                                                                           |
| ------- | ---------------------------------------------------------------------------------- |
| `shop`  | Jatah per menit toko                                                               |
| `key`   | Jatah `GET /key`, juga dipakai oleh panggilan yang ditolak sebelum tokonya terbuka |
| `busy`  | Terlalu banyak permintaan bersamaan. Panggil satu per satu                         |
| `ip`    | Terlalu banyak kunci salah dari alamat itu                                         |

Beberapa panggilan punya batas sendiri:

| `scope`             | Batasnya                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `orders_hour`       | 300 pesanan baru per jam di satu outlet, termasuk yang sudah dibayar                          |
| `reservations_hour` | 300 reservasi baru per jam per toko. Kiriman ulang tidak dihitung                             |
| `holiday`           | 120 kali per jam per toko, untuk menutup dan membuka seluruh toko                             |
| `image_url`         | Foto dari link: 120 per jam dan satu per satu untuk tiap toko, dua sekaligus untuk semua toko |

`busy` juga bisa datang setelah fotonya terambil. Kirim lagi, isinya sama.

## Riwayat

Pembacaan pertama dimulai dari `history_from`, sesuai riwayat paket toko. Setelah itu tidak ada yang ditahan: perubahan pada pesanan lama tetap dikirim.

Perlu lebih dari ini? [Ceritakan kebutuhannya](/pos/integration/help).
