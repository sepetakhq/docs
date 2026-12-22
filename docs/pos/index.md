---
title: POS
description: Tiga cara menghubungkan program ke kasir, toko online, stok, dan laporan. Mulai di sini untuk memilih yang tepat.
slug: /pos
sidebar_position: 2
hide_table_of_contents: true
---

import Petak from '@site/src/components/Petak';

# POS

Kasir, toko online, stok, dan laporan dalam satu sistem. Ada tiga cara menghubungkan program Anda; pilih menurut yang ingin dibuat.

## Pilih caranya

<div className="cards">
<div className="pick">

<Petak lit="048" />

### [API Integrasi](/pos/integration)

Data toko mengalir ke sistem Anda, dan sebaliknya: penjualan, stok, produk, pesanan, dan pengeluaran.

- Server ke server
- Kunci `sak_…` dari pemilik toko
- Mulai paket Mula

</div>
<div className="pick">

<Petak lit="01235" />

### [API Toko Online](/pos/storefront)

Situs belanja buatan Anda sendiri, dari katalog sampai pembayaran, dengan stok yang sama dengan Kasir.

- Dari halaman web atau server
- Tanpa kunci
- Semua paket

</div>
<div className="pick">

<Petak lit="13457" />

### [Asisten AI](/pos/ai)

Bertanya atau memberi perintah ke toko dengan kalimat biasa, lewat Claude, ChatGPT, dan lainnya.

- Tidak perlu menulis program
- Masuk dengan akun Sepetak
- Semua paket

</div>
</div>

## Pekerjaan yang paling sering

<div className="cards small">
<div className="pick">

### [Salin penjualan](/pos/integration/sales)

Semua pesanan ke sistem Anda, selalu lengkap.

</div>
<div className="pick">

### [Bukukan ke jurnal](/pos/integration/journal)

Dari penjualan ke jurnal yang seimbang.

</div>
<div className="pick">

### [Pesanan dari GoFood](/pos/integration/outside-orders)

Masuk dapur, stok, dan laporan.

</div>
<div className="pick">

### [Kirim stok](/pos/integration/edit-stock)

Barang masuk dan hasil hitungan dari gudang.

</div>
<div className="pick">

### [Checkout](/pos/storefront/checkout)

Dari keranjang ke pesanan di situs Anda.

</div>
<div className="pick">

### [Hubungkan Claude atau ChatGPT](/pos/ai/connect)

Selesai dalam beberapa menit.

</div>
</div>

## Memakai lebih dari satu?

Baca [Konvensi](/pos/conventions) dulu. Kunci satu cara tidak berlaku di cara lain, dan jumlah barang ditulis berbeda: 1,25 kg adalah `1.25` di API Integrasi dan `1250` di API Toko Online.
