---
title: Buat pesanan
description: Dari menu ke pesanan yang diambil pembeli di toko, dibayar lewat link atau di Kasir. Untuk bot WhatsApp atau aplikasi sendiri.
sidebar_position: 30
---

# Buat pesanan

Untuk bot WhatsApp atau aplikasi sendiri: pembeli memesan di tempat Anda, lalu mengambilnya di toko. Perlu izin **Pesanan**.

Uangnya sudah Anda terima di tempat lain? Baca [Pesanan dari GoFood atau website sendiri](/pos/integration/outside-orders). Pembeli duduk di meja? Baca [Meja dan reservasi](/pos/integration/tables).

Toko harus menyalakan Kasir, Layar Pesanan, dan Ambil nanti di **Pengaturan › Fitur toko**, ditambah Link bayar untuk pembayaran lewat link. Ada yang mati? Menunya tetap terbaca, tetapi hitungan dan pesanan dijawab `409`, misalnya `409 pickup_off`. Ambil nanti juga bisa dimatikan untuk satu outlet, di Pengaturan › Outlet.

1. **Menu**: `GET /shops/{shop}/menu` memberi yang bisa dipesan sekarang di satu outlet, dengan harga setelah promosi di `unit_price`. **Pajak dan biaya layanan belum termasuk**: `taxes` dengan `inclusive` `false` dan `service_charge` ditambahkan di atasnya. Beri tahu pembeli sejak awal.
2. **Hitung**: `POST /shops/{shop}/orders/quote` memberi totalnya, dengan layanan dan pajak. Tidak menyimpan apa pun.
3. **Buat**: setelah pembeli setuju, `POST /shops/{shop}/orders` dengan `expected_total` dari langkah 2.
4. **Ikuti**: [lihat di bawah](#mengikuti-pesanan).

```python title="pesan.py"
import sys
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
def kirim(path, isi):
    r = sesi.post(API + shop + path, json=isi, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r

menu = ambil(shop + '/menu')
kopi = next(p for p in menu['products'] if p['name'] == 'Kopi Susu Gula Aren' and p['orderable'])
ukuran = next(v for v in kopi['variants'] if v['orderable'])
baris = [{'product_id': kopi['id'], 'variant_id': ukuran['id'], 'qty': 2, 'note': 'gula sedikit'}]

hitung = kirim('/orders/quote', {'outlet_id': menu['outlet_id'], 'pay_by': 'link', 'lines': baris}).json()
print('Total', hitung['total'])                # tanyakan ke pembeli

pesanan = {
    'external_id': 'wabot-' + (sys.argv[1] if len(sys.argv) > 1 else '1'),  # nomor Anda, sekali pakai
    'pay_by': 'link',
    'outlet_id': menu['outlet_id'],
    'customer': {'name': 'Nadia', 'phone': '081234567890'},
    'lines': baris,
    'expected_total': hitung['total'],
}
r = kirim('/orders', pesanan)
print(r.status_code, r.json()['number'], r.json()['track_url'])   # kirim link ini ke pembeli
r = kirim('/orders', pesanan)                  # jawaban hilang? kirim lagi, isinya sama
print(r.status_code, r.json()['number'], 'dibuat lagi:', r.headers['X-Changed'])
```

Barang di `lines` boleh juga disebut dengan `sku` saja, tanpa ID.

## Pilihan tambahan

Produk dengan `modifier_groups` di menu bertanya dulu, misalnya jenis susu. Kirim ID jawabannya di barisnya. `required` `true` berarti wajib dijawab, dan `max` adalah jumlah jawaban paling banyak:

```json
{
  "outlet_id": "…",
  "pay_by": "at_pickup",
  "lines": [{"product_id": "…", "qty": 1, "modifiers": [{"id": "…"}]}]
}
```

## Cara bayar

| `pay_by`    | Pembeli                                                                                                         | Toko mulai membuat | Kalau tidak jadi                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------- |
| `link`      | Membayar di halaman `track_url`                                                                                 | Setelah uang masuk | Hangus sendiri, 24 jam kalau `expires_hours` tidak diisi             |
| `at_pickup` | Membayar di Kasir saat mengambil, atau transfer yang [Anda catat](/pos/integration/edit-order#catat-pembayaran) | Saat itu juga      | Tidak pernah hangus. [Batalkan](/pos/integration/edit-order) sendiri |

`deposit` meminta DP dulu di link. `ready_by` tampil ke pembeli sebagai janji, jadi sepakati dulu dengan toko.

Pembeli punya kode voucher? Kirim `voucher_code` saat menghitung dan saat membuat ([caranya](/pos/integration/promotions#kode-voucher-di-pesanan)).

## Mengikuti pesanan

Baca [daftar pesanan](/pos/integration/sales) dengan cursor. Satu panggilan tiap beberapa detik cukup untuk semua pesanan sekaligus, dan tiap langkah mengirim pesanannya lagi.

| Yang terjadi            | Yang terisi                 | `status`                   |
| ----------------------- | --------------------------- | -------------------------- |
| Pesanan dibuat          | `expires_at` untuk `link`   | `awaiting_payment`         |
| DP masuk                | `deposit_paid` lebih dari 0 | `awaiting_payment`         |
| Lunas                   | `paid_at`                   | `completed`                |
| Siap diambil            | `ready_at`                  | Tidak berubah              |
| Sudah diambil           | `collected_at`              | `completed`                |
| Dibatalkan, atau hangus | `cancelled_at`              | `cancelled` atau `expired` |

**`completed` berarti lunas, bukan sudah diambil.** Periksa dari yang paling akhir: batal, diambil, siap, lalu lunas. Dengan `at_pickup`, pesanan siap sebelum dibayar.

`kitchen_status` menyebut pekerjaan di dapur: `new`, `preparing`, `ready`, lalu `done`. Isinya `null` selama pesanan `link` belum dibayar.

Pembeli kehilangan link bayarnya? `GET /shops/{shop}/orders/{id}/pay-link` menjawab alamat yang sama dan sisa tagihannya. Perlu izin **Data pelanggan**.

## Yang perlu diketahui

- Toko libur? `closed` di menu bernilai `true`, dan pesanan dijawab `409 store_closed`. `closed_until` menyebut sampai kapan, kalau toko mengisinya. Jam buka harian hanya teks untuk dibaca orang, `opening_hours` di daftar outlet; pesanan di luar jam itu tetap diterima.
- **`external_id` adalah nomor Anda**, dan disimpan selamanya. Jangan isi nama atau nomor HP pembeli; nomor HP di pesanan itu ditolak. Pesanan yang sudah batal atau hangus perlu nomor baru.
- Total berubah sejak dihitung? `409 price_changed` menyebut `details.total` yang baru. Tanyakan lagi ke pembeli.
- Barang habis? `409 items_unavailable` menyebut barisnya dan sisanya. Baris yang salah tulis dijawab `400 invalid_lines`.
- Pilihan tambahan yang wajib tetapi belum dipilih, atau salah pilih, dijawab `400 invalid_lines`, dan `group_name` menyebut pertanyaannya. Pilihan yang baru saja habis dijawab `409 items_unavailable`.
- `track_url` selalu sama setiap kali permintaan yang sama dikirim ulang.
- Sepetak hanya mengirim satu email, saat barang siap diambil. Konfirmasi pesanan adalah tugas Anda.
- Satu pesanan memuat paling banyak 50 baris dan 99 per barang. Lebih dari itu, pecah menjadi beberapa pesanan.
