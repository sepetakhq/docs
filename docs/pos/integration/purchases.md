---
title: Pemasok & pesan barang
description: Salin pemasok dan pesan barang bisnis, lalu cocokkan dengan tagihan dan barang yang masuk.
sidebar_position: 26
---

# Pemasok & pesan barang

Perlu izin **Pemasok & pesan barang** (`purchases`), yang belum menyala pada kunci lama. Hanya untuk membaca: belum ada yang bisa ditulis.

Program ini menyalin keduanya, lalu menampilkan pesan barang yang masih ditunggu.

```python title="pembelian.py"
from sinkron import db, json, salin, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
for nama in ('suppliers', 'purchase-orders'):
    salin(f'{shop}/{nama}')

def simpanan(nama):
    baris = db.execute('SELECT isi FROM salinan WHERE daftar = ?', (f'{shop}/{nama}',))
    return [json.loads(isi) for (isi,) in baris]

pemasok = {s['id']: s['name'] for s in simpanan('suppliers')}
for p in sorted(simpanan('purchase-orders'), key=lambda p: p['number']):
    if p['status'] != 'sent':
        continue
    print('No.', p['number'], pemasok.get(p['supplier_id']))
    for b in p['lines']:
        print('  ', b['name'], b['variant'] or '', b['qty'], b['unit'])
```

## Menyalin

- `GET /shops/{shop}/suppliers` dan `GET /shops/{shop}/purchase-orders` memakai [cursor yang sama caranya dengan pesanan](/pos/integration/sales). Simpan menurut `id`, ganti seluruhnya.
- `GET /shops/{shop}/suppliers/{id}` dan `GET /shops/{shop}/purchase-orders/{id}` membaca satu.
- Pemasok yang diarsipkan ikut terkirim, dengan `archived_at` terisi.
- Pembacaan pertama pesan barang hanya sejauh riwayat paket bisnis.
- Bisa dibaca di semua paket, juga saat **Pemasok & pesan barang** dimatikan.
- `unit_cost` dan `received_cost` berisi `null` tanpa izin **Harga modal & resep**. `note` berisi `null` tanpa **Data pelanggan**.

## Status

| `status`    | Di backoffice   |
| ----------- | --------------- |
| `draft`     | Draf            |
| `sent`      | Menunggu barang |
| `received`  | Diterima        |
| `cancelled` | Dibatalkan      |

Kalau barang datang kurang dan sisanya masih ditunggu, sisanya menjadi pesan barang baru. `follows_id` di pesan barang itu menunjuk yang lama.

## Baris

- `qty` yang dipesan, `qty_received` yang datang. `qty` 0: barangnya datang tanpa dipesan.
- `qty_received` bisa dibetulkan bisnis sesudah diterima. Pesan barangnya datang lagi lewat cursor.
- Harga di baris adalah harga satu satuan, dibulatkan ke rupiah. Harga per kemasan yang tidak habis dibagi membuat `qty` × harga meleset beberapa rupiah, jadi **jangan dijumlah untuk mendapat tagihannya**.

## Tagihan dan barang masuk

| Yang dicari  | Ada di                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| Tagihannya   | [Pengeluaran](/pos/integration/expenses) dengan `ref_id` sama dengan `id` pesan barang. Perlu **Keuangan**   |
| Barang masuk | [Pergerakan stok](/pos/integration/edit-stock#pergerakan) dengan `ref_type` `receipt` dan `ref_id` yang sama |

Pesan barang yang sudah diterima bisa belum punya tagihan: totalnya belum diisi bisnis. Pengeluarannya muncul begitu diisi.
