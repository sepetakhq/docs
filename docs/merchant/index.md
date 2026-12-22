---
title: API toko
description: Hubungkan ERP, akuntansi, gudang, atau bot pesanan ke toko Sepetak. Dari server ke server, dengan kunci API, mulai paket Mula.
slug: /merchant
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# API toko

Hubungkan ERP, akuntansi, gudang, atau bot pesanan Anda ke toko Sepetak. Server Anda yang memanggil, dengan kunci API dari pemilik toko.

- **Alamat:** `https://api.sepetak.com/api/merchant/v1`
- **Kunci:** `sak_…`, dibuat [pemilik toko](/merchant/kunci)
- **Paket:** mulai Mula. Mau mencoba dulu? Ada [30 hari gratis untuk pengembang](/merchant/uji-coba)
- **Referensi:** [semua alamat dan field](/merchant/api), dalam bahasa Inggris
- **Spesifikasi:** [`openapi.json`](https://api.sepetak.com/api/merchant/v1/openapi.json) (OpenAPI 3.1), bisa dibuka tanpa kunci

## Pakai AI? Salin prompt ini

<CopyPrompt text="Read https://docs.sepetak.com/llms.txt first, follow its Merchant API rules exactly, and open the pages you need from it. Then write a server-side program that connects my system to my Sepetak shop. Read the API key from the environment variable SEPETAK_KEY; never ask me to paste it, print it or write it in a file. Start with GET /key to list the shops, then ask me what to sync and where to store it." />

## Pilih pekerjaannya

| Yang ingin dilakukan                             | Baca                                            | Izin di kunci                |
| ------------------------------------------------ | ----------------------------------------------- | ---------------------------- |
| Menyalin penjualan ke sistem lain                | [Salin penjualan](/merchant/penjualan)          | Tidak perlu                  |
| Membukukan penjualan ke akuntansi                | [Bukukan ke jurnal](/merchant/jurnal)           | Tidak perlu                  |
| Mengambil angka penjualan, laba-rugi, atau pajak | [Laporan](/merchant/laporan)                    | Harga modal, untuk laba-rugi |
| Menyalin produk dan stok                         | [Produk dan stok](/merchant/produk-stok)        | Tidak perlu                  |
| Menyalin pelanggan ke CRM                        | [Pelanggan](/merchant/pelanggan)                | Data pelanggan               |
| Dikabari begitu ada yang berubah                 | [Webhook](/merchant/webhook)                    | Tidak perlu                  |
| Mengirim harga, produk, dan foto                 | [Ubah harga dan produk](/merchant/harga-produk) | Harga & produk               |
| Mengirim barang masuk atau hasil hitungan        | [Ubah stok](/merchant/ubah-stok)                | Stok                         |
| Menerima pesanan dari bot WhatsApp atau aplikasi | [Buat pesanan](/merchant/buat-pesanan)          | Pesanan                      |
| Mengirim resi, menyelesaikan, atau membatalkan   | [Ubah pesanan](/merchant/ubah-pesanan)          | Pesanan                      |

Baru mulai? [Buat kunci](/merchant/kunci), lalu lakukan [panggilan pertama](/merchant/mulai). Sekitar lima menit.

Sebelum dipakai sungguhan, baca [Kesalahan](/merchant/kesalahan), [Batas](/merchant/batas), dan [Uji coba](/merchant/uji-coba). Pemakaiannya diatur [Ketentuan API](https://sepetak.com/syarat/api).

## In English

The merchant API connects your own server to a Sepetak shop. Base URL `https://api.sepetak.com/api/merchant/v1`, header `Authorization: Bearer sak_…`, shops on the Mula plan and up. The owner makes the key in the backoffice under Pengaturan › Domain & API › Kunci API and ticks what it may change. Start with `GET /key`. Lists are read with a cursor; prices, products, photos, stock and orders can be written. The [reference](/merchant/api) is in English.
