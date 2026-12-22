---
title: Storefront API
description: Buat situs belanja sendiri di atas toko Sepetak, dari katalog sampai checkout. Tanpa kunci, di semua paket.
slug: /storefront
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Storefront API

Buat situs belanja sendiri di atas toko Sepetak. Situs Anda memakai API yang sama dengan template toko online kami, dengan produk dan stok yang sama dengan Kasir.

- **Alamat:** `https://<toko>.sepetak.com/api/v1`, atau domain lain milik toko itu
- **Kunci:** tidak ada. Toko dikenali dari alamatnya
- **Paket:** semua. Halaman web perlu [domain yang terpasang di toko](/guide/access)
- **Referensi:** [semua alamat dan field](/api), dalam bahasa Inggris
- **Spesifikasi:** [`openapi.json`](https://sepetak.com/openapi.json) (OpenAPI 3.1)

Menyalin penjualan atau stok ke ERP atau akuntansi? Itu [API toko](/merchant).

## Pakai AI? Salin prompt ini

<CopyPrompt text="Read https://docs.sepetak.com/llms.txt first, follow its Storefront API rules exactly, and open the pages you need from it. Then build a storefront for my Sepetak shop at https://<shop>.sepetak.com/api/v1: product list, product page, cart, checkout and order tracking. Ask me for the shop address. No API key is needed. Do not place test orders on a shop I have not named." />

## Urutan membaca

1. [Akses](/guide/access): siapa yang boleh memanggil, dan memasang domain
2. [Mulai cepat](/guide/quickstart): satu `fetch`
3. [Produk](/guide/products): kapan tombol beli menyala, varian, dan barang per kg
4. [Pengiriman](/guide/shipping): ongkir tetap, ongkir otomatis, dan peta GoSend/Grab
5. [Checkout](/guide/checkout): dari keranjang ke pesanan
6. [Pembayaran](/guide/payments): yang ditampilkan untuk tiap cara bayar
7. [Uji coba](/guide/testing), [Kesalahan](/guide/errors), dan [Batas](/guide/limits), sebelum dipakai pembeli
