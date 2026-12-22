---
title: API Toko Online
description: Buat situs belanja sendiri di atas toko Sepetak, dari katalog sampai checkout. Tanpa kunci, di semua paket.
slug: /pos/storefront
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# API Toko Online

Buat situs belanja sendiri di atas toko Sepetak. Situs Anda memakai API yang sama dengan template toko online kami, dengan produk dan stok yang sama dengan Kasir.

- **Alamat:** `https://<toko>.sepetak.com/api/v1`, atau domain lain milik toko itu
- **Kunci:** tidak ada. Toko dikenali dari alamatnya
- **Paket:** semua. Halaman web perlu [domain yang terpasang di toko](/pos/storefront/access)
- **Spesifikasi:** [`openapi.json`](https://sepetak.com/openapi.json) (OpenAPI 3.1)

## Mulai

1. [Akses](/pos/storefront/access): siapa yang boleh memanggil, dan memasang domain
2. [Mulai cepat](/pos/storefront/quickstart): satu `fetch`
3. Bangun halamannya, menurut urutan di bawah

## Pakai AI? Salin prompt ini

<CopyPrompt text="Read https://docs.sepetak.com/id/llms.txt first, follow its Storefront API rules exactly, and open the pages you need from it. Then build a storefront for my Sepetak shop at https://<shop>.sepetak.com/api/v1: product list, product page, cart, checkout and order tracking. Ask me for the shop address. No API key is needed. Do not place test orders on a shop I have not named." />

## Dari katalog sampai lunas

<div className="cards small">
<div className="pick">

### [Produk](/pos/storefront/products)

Tombol beli, varian, dan barang per kg.

</div>
<div className="pick">

### [Pengiriman](/pos/storefront/shipping)

Ongkir tetap, otomatis, dan peta GoSend/Grab.

</div>
<div className="pick">

### [Checkout](/pos/storefront/checkout)

Dari keranjang ke pesanan.

</div>
<div className="pick">

### [Pembayaran](/pos/storefront/payments)

Yang ditampilkan untuk tiap cara bayar.

</div>
</div>

Sebelum dipakai pembeli: [Uji coba](/pos/storefront/testing), [Kesalahan](/pos/storefront/errors), dan [Batas](/pos/storefront/limits).
