---
title: Pengeluaran
description: Salin pengeluaran toko ke akuntansi, atau kirim tagihan dan pembayarannya ke Sepetak supaya Laba-rugi lengkap.
sidebar_position: 15
---

# Pengeluaran

Membaca perlu izin **Keuangan**, mengubah perlu **Pengeluaran**.

## Menyalin

`GET /shops/{shop}/expenses` memakai [cursor yang sama caranya dengan pesanan](/pos/integration/sales). Yang dihapus datang lagi dengan `deleted_at` terisi, dan tidak dihitung lagi. `GET /shops/{shop}/expenses/{id}` membaca satu pengeluaran.

| Field    | Nilai            | Artinya                                                                    |
| -------- | ---------------- | -------------------------------------------------------------------------- |
| `kind`   | `expense`        | Biaya, mengurangi laba                                                     |
|          | `stock_purchase` | Belanja barang. Tidak mengurangi laba, karena barang dihitung saat terjual |
| `source` | `manual`         | Diketik di backoffice, atau dikirim lewat API                              |
|          | `receipt`        | Barang masuk yang punya tagihan                                            |
|          | `drawer`         | Uang dari laci kas                                                         |
|          | `payroll`        | Gaji yang dibayar, satu jumlah tanpa nama                                  |

`amount` adalah tagihannya, `paid_amount` yang sudah dibayar, dan `remaining` utangnya.

`supplier_id` menunjuk [pemasoknya](/pos/integration/purchases), dan tetap sama walau namanya diganti. Isinya `null` kalau pemasoknya belum tercatat.

Tagihan dari pesan barang punya `source` `receipt`, dan `ref_id`-nya ID pesan barang. Selama belum dibayar sama sekali, `amount`-nya bisa berubah, atau tagihannya terhapus (`deleted_at`), saat bisnis membetulkan jumlah yang datang.

## Mengirim

Program ini mencatat tagihan yang belum dibayar, lalu pembayarannya. Dijalankan dua kali, keduanya tetap satu.

```python title="tagihan.py"
import sys
from sinkron import API, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

def kirim(path, nomor, isi):
    r = sesi.post(f'{API}/shops/{toko[0]}/expenses{path}', json=isi, timeout=30, headers={'Idempotency-Key': nomor})
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

tagihan = kirim('', 'INV-0912', {                             # nomor dokumen Anda
    'kind': 'expense', 'category': 'Listrik & air', 'supplier': 'PLN', 'note': 'Tagihan Desember',
    'amount': 750000, 'paid_amount': 0, 'spent_on': '2026-12-14', 'due_on': '2026-12-28'})
print('Tercatat', tagihan['id'])

tagihan = kirim(f"/{tagihan['id']}/payments", 'INV-0912-bayar', {'amount': 750000, 'paid_on': '2026-12-20'})
print('Sisa', tagihan['remaining'])
```

- **Tidak ada uang yang bergerak.** Panggilan ini hanya mencatat. Cara bayarnya tidak punya field; tulis di `note` kalau perlu.
- Dikirim ulang, `POST /shops/{shop}/expenses` memberi jawaban pertamanya, bukan utang saat ini. Untuk itu, baca `GET /shops/{shop}/expenses/{id}`.
- Tanpa `paid_amount`, pengeluaran dianggap lunas pada `spent_on`.
- Uang yang diambil dari laci dicatat staf di Kasir, dan menjadi pengeluaran dengan sendirinya. Dikirim lagi ke sini, terhitung dua kali.
- Tulis `category` persis seperti di toko. Laporan menjumlah kata yang sama.
- Tanpa `outlet_id`, pengeluarannya milik seluruh toko.

## Memperbaiki

| Panggilan                                               | Gunanya                                                                      |
| ------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `POST /shops/{shop}/expenses`                           | Mencatat pengeluaran                                                         |
| `PATCH /shops/{shop}/expenses/{id}`                     | Mengubah field yang dikirim. `amount` tidak bisa di bawah yang sudah dibayar |
| `POST /shops/{shop}/expenses/{id}/payments`             | Mencatat pembayaran, paling banyak sebesar `remaining`                       |
| `DELETE /shops/{shop}/expenses/{id}/payments/{payment}` | Membatalkan catatan pembayaran. Menjadi utang lagi                           |
| `DELETE /shops/{shop}/expenses/{id}`                    | Menghapus. Masih terbaca, dan tidak dihitung lagi                            |
| `POST /shops/{shop}/expenses/{id}/restore`              | Mengembalikan yang dihapus, beserta pembayarannya                            |

Hanya `source` `manual` yang bisa diubah atau dihapus. Pembayaran juga bisa dicatat untuk `receipt`. Yang lain dijawab `409 expense_locked` atau `409 expense_payroll`, dan diurus di backoffice.
