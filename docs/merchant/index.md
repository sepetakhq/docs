---
title: API toko
description: Hubungkan ERP, akuntansi, gudang, atau bot pesanan ke toko Sepetak. Dari server ke server, dengan kunci API, mulai paket Mula.
slug: /merchant
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# API toko

Hubungkan ERP, akuntansi, gudang, software gaji, atau bot pesanan Anda ke toko Sepetak. Server Anda yang memanggil, dengan kunci API dari pemilik toko.

- **Alamat:** `https://api.sepetak.com/merchant/v1`
- **Kunci:** `sak_…`, dibuat [pemilik toko](/merchant/kunci)
- **Paket:** mulai Mula. Mau mencoba dulu? Ada [30 hari gratis untuk pengembang](/merchant/uji-coba)
- **Referensi:** [semua alamat dan field](/merchant/api), dalam bahasa Inggris
- **Spesifikasi:** [`openapi.json`](https://api.sepetak.com/merchant/v1/openapi.json) (OpenAPI 3.1), bisa dibuka tanpa kunci

## Pakai AI? Salin prompt ini

<CopyPrompt text="Read https://docs.sepetak.com/llms.txt first, follow its Merchant API rules exactly, and open the pages you need from it. Then write a server-side program that connects my system to my Sepetak shop. Read the API key from the environment variable SEPETAK_KEY; never ask me to paste it, print it or write it in a file. Start with GET /key to list the shops, then ask me what to sync and where to store it." />

## Pilih pekerjaannya

### Penjualan dan uang

| Yang ingin dilakukan                             | Baca                                                       | Izin di kunci                        |
| ------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------ |
| Menyalin penjualan ke sistem lain                | [Salin penjualan](/merchant/penjualan)                     | Tidak perlu                          |
| Dikabari begitu ada yang berubah                 | [Webhook](/merchant/webhook)                               | Tidak perlu                          |
| Mengambil angka penjualan, laba-rugi, atau pajak | [Laporan](/merchant/laporan)                               | Harga modal & resep, untuk laba-rugi |
| Membukukan penjualan ke akuntansi                | [Bukukan ke jurnal](/merchant/jurnal)                      | Tidak perlu                          |
| Mencocokkan uang masuk dan penarikan Saldo       | [Cocokkan uang masuk dengan bank](/merchant/cocokkan-uang) | Keuangan, Pembayaran dari luar       |
| Menyalin atau mengirim biaya dan tagihan         | [Pengeluaran](/merchant/pengeluaran)                       | Keuangan, Pengeluaran                |

### Produk dan stok

| Yang ingin dilakukan                                     | Baca                                                      | Izin di kunci                             |
| -------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------- |
| Menyalin produk dan stok                                 | [Produk dan stok](/merchant/produk-stok)                  | Tidak perlu                               |
| Mengirim harga, produk, dan foto                         | [Ubah harga dan produk](/merchant/harga-produk)           | Harga & produk                            |
| Mengatur ukuran, topping, dan kategori                   | [Varian, topping, dan kategori](/merchant/varian-topping) | Harga & produk                            |
| Mengirim barang masuk, hasil hitungan, atau barang habis | [Ubah stok](/merchant/ubah-stok)                          | Stok                                      |
| Mengirim resep dan hasil dapur                           | [Resep dan produksi](/merchant/resep-produksi)            | Harga & produk, Harga modal & resep, Stok |
| Memindahkan barang antar-outlet                          | [Transfer antar-outlet](/merchant/transfer)               | Stok                                      |

### Pesanan

| Yang ingin dilakukan                                 | Baca                                                               | Izin di kunci                 |
| ---------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------- |
| Menerima pesanan dari bot WhatsApp atau aplikasi     | [Buat pesanan](/merchant/buat-pesanan)                             | Pesanan                       |
| Memasukkan pesanan yang sudah dibayar di tempat lain | [Pesanan dari GoFood atau website sendiri](/merchant/pesanan-luar) | Pesanan, Pembayaran dari luar |
| Menerima reservasi dan pesanan dari meja             | [Meja dan reservasi](/merchant/meja)                               | Pesanan                       |
| Mengirim resi, menandai siap, lunas, atau batal      | [Ubah pesanan](/merchant/ubah-pesanan)                             | Pesanan                       |

### Pelanggan, kru, dan toko

| Yang ingin dilakukan                | Baca                                             | Izin di kunci                |
| ----------------------------------- | ------------------------------------------------ | ---------------------------- |
| Menyalin pelanggan ke CRM           | [Pelanggan](/merchant/pelanggan)                 | Data pelanggan               |
| Menampilkan dan memberi poin        | [Poin pelanggan](/merchant/poin)                 | Data pelanggan, Promo & poin |
| Membuat promosi dan kode voucher    | [Promosi dan voucher](/merchant/promo)           | Promo & poin                 |
| Mengirim jam kerja ke software gaji | [Absensi untuk software gaji](/merchant/absensi) | Data kru                     |
| Menutup toko saat libur             | [Libur dan pengumuman](/merchant/libur)          | Libur & pengumuman           |

## Yang tidak bisa lewat API

- Menarik Saldo, mengembalikan pembayaran yang diterima Sepetak, dan menerima uang tunai
- Memesan kurir. Nomor resinya [bisa dikirim](/merchant/ubah-pesanan)
- Menukar poin, dan menghapus data pelanggan
- PIN, gaji per orang, dan mengubah data kru
- Pengaturan toko selain libur dan pengumuman

Semuanya tetap di backoffice atau Kasir.

Baru mulai? [Buat kunci](/merchant/kunci), lalu lakukan [panggilan pertama](/merchant/mulai). Sekitar lima menit.

Sebelum dipakai sungguhan, baca [Kesalahan](/merchant/kesalahan), [Batas](/merchant/batas), dan [Uji coba](/merchant/uji-coba). Pemakaiannya diatur [Ketentuan API](https://sepetak.com/syarat/api).

## In English

The merchant API connects your own server to a Sepetak shop. Base URL `https://api.sepetak.com/merchant/v1`, header `Authorization: Bearer sak_…`, shops on the Mula plan and up. The owner makes the key in the backoffice under Pengaturan › Domain & API › Kunci API and ticks what it may change. Start with `GET /key`. Lists are read with a cursor. Products, stock, orders (also ones paid elsewhere), bookings, promotions, points and expenses can be written; money itself never moves through this API. The [reference](/merchant/api) is in English.
