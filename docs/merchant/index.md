---
title: API toko
description: Hubungkan ERP, akuntansi, gudang, atau aplikasi Anda sendiri ke toko Sepetak. Server ke server, dengan kunci API, mulai paket Mula.
slug: /merchant
sidebar_position: 1
---

# API toko

API toko menyalin data toko Sepetak ke sistem lain: ERP, akuntansi, gudang, atau laporan Anda sendiri. Server Anda yang memanggil, dengan kunci API dari pemilik toko.

Yang bisa dibaca: pesanan, produk, kategori, stok per outlet, outlet, serta laporan penjualan, laba-rugi, dan pajak.

<!-- part:!write -->

Mengubah data lewat API ini sedang disiapkan.

<!-- /part -->

- **Alamat:** `https://api.sepetak.com/api/merchant/v1`
- **Paket:** mulai Mula
- **Referensi:** [semua alamat dan field](/merchant/api), dalam bahasa Inggris
- **Spesifikasi:** [`openapi.json`](https://api.sepetak.com/api/merchant/v1/openapi.json) (OpenAPI 3.1), bisa dibuka tanpa kunci
- **Ketentuan:** [Ketentuan API](https://sepetak.com/syarat/api)

## Pilih API yang tepat

| Anda ingin                                                  | Pakai                      | Kunci              | Paket       |
| ----------------------------------------------------------- | -------------------------- | ------------------ | ----------- |
| Menghubungkan ERP, akuntansi, gudang, atau aplikasi sendiri | **API toko** (halaman ini) | `sak_…`            | Mulai Mula  |
| Membuat situs toko online sendiri untuk pembeli             | [Storefront API](/)        | Tanpa              | Semua paket |
| Bertanya atau memberi perintah lewat Claude atau ChatGPT    | [MCP](/guide/mcp)          | `spk_…` atau login | Semua paket |

Kunci `sak_` dan `spk_` tidak bisa saling menggantikan.

## Urutan membaca

1. [Buat kunci](/merchant/kunci)
2. [Panggilan pertama](/merchant/mulai), sekitar lima menit
3. [Salin penjualan](/merchant/penjualan), bagian yang paling penting
4. Halaman untuk pekerjaan Anda, di bawah
5. [Kesalahan](/merchant/kesalahan) dan [Batas](/merchant/batas), sebelum dipakai sungguhan

## Menurut pekerjaan

- Akuntansi: [Salin penjualan](/merchant/penjualan#membukukan-ke-jurnal) dan [Laporan](/merchant/laporan)
- Katalog dan stok di sistem lain: [Produk dan stok](/merchant/produk-stok)

<!-- part:customers -->

- CRM: [Pelanggan](/merchant/pelanggan)

<!-- /part -->

<!-- part:webhook -->

- Dikabari begitu ada yang berubah: [Webhook](/merchant/webhook)

<!-- /part -->

<!-- part:products -->

- ERP yang memegang harga dan produk: [Ubah harga dan produk](/merchant/harga-produk)

<!-- /part -->

<!-- part:stock -->

- Gudang yang memegang stok: [Ubah stok](/merchant/ubah-stok)

<!-- /part -->

<!-- part:orders -->

- Pengiriman: [Ubah pesanan](/merchant/ubah-pesanan)

<!-- /part -->

<!-- part:create -->

- Bot WhatsApp atau aplikasi pesan sendiri: [Buat pesanan](/merchant/buat-pesanan)

<!-- /part -->

## In English

The merchant API connects your own server to a Sepetak shop. Base URL `https://api.sepetak.com/api/merchant/v1`, header `Authorization: Bearer sak_…`, shops on the Mula plan and up. The owner makes the key in the backoffice under Pengaturan › Domain & API › Kunci API. Start with `GET /key`, then follow `next_cursor` on each list. The [reference](/merchant/api) is in English.
