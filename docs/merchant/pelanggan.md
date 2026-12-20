---
title: Pelanggan
description: Salin daftar pelanggan ke CRM Anda, dan hapus yang meminta datanya dihapus.
sidebar_position: 13
---

# Pelanggan

`GET /shops/{shop}/customers` memuat semua orang yang pernah memesan dan meninggalkan nomor HP: nama, HP, email, poin, dan kapan terakhir datang. Perlu izin **Data pelanggan**.

Caranya sama dengan [pesanan](/merchant/penjualan):

```python title="pelanggan.py"
from sinkron import db, salin, toko

for t in toko:
    salin(f'/shops/{t}/customers')
print(db.execute("SELECT COUNT(*) FROM salinan WHERE daftar LIKE '%/customers'").fetchone()[0], 'pelanggan')
```

`customer_id` di pesanan menunjuk `id` di daftar ini.

## Yang meminta dihapus

Pembeli berhak meminta datanya dihapus. Toko menghapusnya di Sepetak, lalu barisnya datang sebagai:

```json
{"id": "0192d1c0-0000-7000-8000-0000000000c1", "deleted": true}
```

**Hapus semua yang Anda simpan tentang orang itu**, juga di luar salinan ini. Pesanannya ikut dikirim ulang tanpa nama.

Setiap pembacaan tanpa cursor menyebut semua yang pernah dihapus, jadi salinan lama pun ikut tahu. ID yang tidak Anda kenal boleh dilewati.

## Pemakaian data

Toko menyimpan kontak ini untuk melayani pesanan. Tidak ada yang menyetujui pesan promosi. Simpan hanya yang diperlukan.
