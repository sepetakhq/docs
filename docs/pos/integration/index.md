---
title: API Integrasi
description: Hubungkan ERP, akuntansi, gudang, atau bot pesanan ke toko Sepetak. Dari server ke server, dengan kunci API, di semua paket.
slug: /pos/integration
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# API Integrasi

Hubungkan akuntansi, ERP, gudang, software gaji, atau bot pesanan ke toko. Server Anda yang memanggil, dengan kunci dari pemilik toko.

- **Alamat:** `https://api.sepetak.com/merchant/v1`
- **Kunci:** `sak_…`, dibuat [pemilik toko](/pos/integration/create-key)
- **Paket:** semua, termasuk Gratis. [Batas per menit](/pos/integration/limits) mengikuti paket
- **Spesifikasi:** [`openapi.json`](https://api.sepetak.com/merchant/v1/openapi.json) (OpenAPI 3.1), bisa dibuka tanpa kunci

## Mulai

1. [Buat kunci](/pos/integration/create-key) di backoffice, atau kirim halamannya ke pemilik toko
2. Lakukan [panggilan pertama](/pos/integration/first-call), sekitar lima menit
3. Pilih pekerjaannya di bawah

## Pakai AI? Salin prompt ini

<CopyPrompt text="Read https://docs.sepetak.com/id/llms.txt first, follow its Integration API rules exactly, and open the pages you need from it. Then write a server-side program that connects my system to my Sepetak shop. Read the API key from the environment variable SEPETAK_KEY; never ask me to paste it, print it or write it in a file. Start with GET /key to list the shops, then ask me what to sync and where to store it." />

## Apa yang ingin Anda lakukan?

### Penjualan dan uang

<div className="cards small">
<div className="pick">

#### [Salin penjualan](/pos/integration/sales)

Semua pesanan dan perubahannya.

</div>
<div className="pick">

#### [Webhook](/pos/integration/webhooks)

Dikabari begitu ada yang berubah.

</div>
<div className="pick">

#### [Laporan](/pos/integration/reports)

Penjualan, laba-rugi, dan pajak.

</div>
<div className="pick">

#### [Bukukan ke jurnal](/pos/integration/journal)

Penjualan ke akuntansi.

</div>
<div className="pick">

#### [Cocokkan uang masuk dengan bank](/pos/integration/bank-matching)

Transfer dan penarikan Saldo.

</div>
<div className="pick">

#### [Pengeluaran](/pos/integration/expenses)

Salin atau kirim biaya dan tagihan.

</div>
</div>

### Produk dan stok

<div className="cards small">
<div className="pick">

#### [Produk dan stok](/pos/integration/products)

Salin produk dan stok tiap outlet.

</div>
<div className="pick">

#### [Ubah harga dan produk](/pos/integration/edit-products)

Harga, produk baru, dan foto.

</div>
<div className="pick">

#### [Varian, topping, dan kategori](/pos/integration/variants)

Ukuran, pilihan, dan kelompoknya.

</div>
<div className="pick">

#### [Ubah stok](/pos/integration/edit-stock)

Barang masuk, hitungan, dan habis.

</div>
<div className="pick">

#### [Resep dan produksi](/pos/integration/recipes)

Bahan baku dan hasil dapur.

</div>
<div className="pick">

#### [Transfer antar-outlet](/pos/integration/transfers)

Kirim dan terima barang.

</div>
<div className="pick">

#### [Pemasok & pesan barang](/pos/integration/purchases)

Salin pembelian ke sistem Anda.

</div>
</div>

### Pesanan

<div className="cards small">
<div className="pick">

#### [Buat pesanan](/pos/integration/create-order)

Dari bot WhatsApp atau aplikasi.

</div>
<div className="pick">

#### [Pesanan dari GoFood atau website sendiri](/pos/integration/outside-orders)

Yang sudah dibayar di tempat lain.

</div>
<div className="pick">

#### [Meja dan reservasi](/pos/integration/tables)

Meja kosong dan pesanan tamu.

</div>
<div className="pick">

#### [Ubah pesanan](/pos/integration/edit-order)

Resi, siap, lunas, atau batal.

</div>
</div>

### Pelanggan, kru, dan toko

<div className="cards small">
<div className="pick">

#### [Pelanggan](/pos/integration/customers)

Salin ke CRM.

</div>
<div className="pick">

#### [Poin pelanggan](/pos/integration/points)

Tampilkan dan beri poin.

</div>
<div className="pick">

#### [Promosi dan voucher](/pos/integration/promotions)

Buat dari sistem Anda.

</div>
<div className="pick">

#### [Absensi untuk software gaji](/pos/integration/attendance)

Jam kerja dan komisi.

</div>
<div className="pick">

#### [Libur dan pengumuman](/pos/integration/holidays)

Tutup dan buka toko.

</div>
</div>

## Yang tidak bisa lewat API

- Menarik Saldo, mengembalikan pembayaran yang diterima Sepetak, dan menerima uang tunai
- Memesan kurir. Nomor resinya [bisa dikirim](/pos/integration/edit-order)
- Menukar poin, dan menghapus data pelanggan
- PIN, gaji per orang, dan mengubah data kru
- Pengaturan toko selain libur dan pengumuman

Semuanya tetap di backoffice atau Kasir.

Sebelum dipakai sungguhan, baca [Kesalahan](/pos/integration/errors), [Batas](/pos/integration/limits), dan [Uji coba](/pos/integration/testing). Pemakaiannya diatur [Ketentuan API](https://sepetak.com/syarat/api).
