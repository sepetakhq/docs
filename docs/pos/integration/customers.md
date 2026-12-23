---
title: Pelanggan
description: Salin daftar pelanggan ke CRM Anda, tambah yang baru, dan hapus yang meminta datanya dihapus.
sidebar_position: 40
---

# Pelanggan

`GET /shops/{shop}/customers` memuat semua orang yang pernah memesan dan meninggalkan nomor HP: nama, HP, email, poin, dan kapan terakhir datang. Perlu izin **Data pelanggan**.

Caranya sama dengan [pesanan](/pos/integration/sales):

```python title="pelanggan.py"
from sinkron import db, salin, toko

for t in toko:
    salin(f'/shops/{t}/customers')
print(db.execute("SELECT COUNT(*) FROM salinan WHERE daftar LIKE '%/customers'").fetchone()[0], 'pelanggan')
```

`customer_id` di pesanan menunjuk `id` di daftar ini.

Satu orang saja? `GET /shops/{shop}/customers/{id}`.

## Tambah dan ganti nama

`POST /shops/{shop}/customers` menambah pelanggan sebelum pesanan pertamanya. Perlu izin **Pesanan** dan **Data pelanggan**.

```json
{"phone": "081234567890", "name": "Nadia"}
```

- Nomor HP adalah orangnya. Nomor yang sudah ada dijawab `200` dengan pelanggan yang lama, dan nama yang Anda kirim tidak disimpan.
- `PATCH /shops/{shop}/customers/{id}` mengganti namanya. Nomor HP tidak bisa diganti: nomor lain berarti pelanggan lain.
- Email diisi pembeli sendiri saat memesan.

## Yang meminta dihapus

Pembeli berhak meminta datanya dihapus. Toko menghapusnya di Sepetak, lalu barisnya datang sebagai:

```json
{"id": "0192d1c0-0000-7000-8000-0000000000c1", "deleted": true}
```

**Hapus semua yang Anda simpan tentang orang itu**, juga di luar salinan ini, **dan jangan mengirimnya lagi**. Kami tidak menyimpan apa pun tentangnya, jadi kami tidak bisa menolak: ia akan tercatat kembali tanpa kemauannya. Pesanannya ikut dikirim ulang tanpa nama.

Setiap pembacaan tanpa cursor menyebut semua yang pernah dihapus, jadi salinan lama pun ikut tahu. ID yang tidak Anda kenal boleh dilewati.

## Pemakaian data

Toko menyimpan kontak ini untuk melayani pesanan. Tidak ada yang menyetujui pesan promosi. Simpan hanya yang diperlukan.
