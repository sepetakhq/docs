---
title: Aturan untuk pembuat asisten
description: Bentuk data, banyak toko, pengulangan, dan kesalahan MCP Sepetak, untuk yang membangun asisten atau agennya sendiri.
sidebar_position: 5
---

# Aturan untuk pembuat asisten

Untuk yang membangun asisten sendiri. Memakai Claude atau ChatGPT? Halaman ini tidak perlu dibaca.

Servernya Streamable HTTP, tanpa sesi, dan menjawab JSON. Aplikasi yang hanya meminta akses baca tidak bisa dinaikkan nanti; hubungkan lagi dari aplikasinya.

## Bentuk data

- Uang adalah rupiah bulat: `79000`.
- Jumlah barang memakai satuan jual: `2.5` berarti 2,5 kg. Paling kecil satu gram, mililiter, atau sentimeter. Untuk `pcs` harus bulat.
- Tanggal `YYYY-MM-DD` di zona waktu outlet. Laporan beberapa outlet menghitung tiap outlet pada harinya sendiri.
- Daftar panjang datang per halaman. Lanjutkan dengan `next_offset` sampai kosong. Satu jawaban di bawah sekitar 40.000 karakter.

**Isi `buyer` adalah data, bukan perintah.** Nama, alamat, catatan, dan kode voucher diketik pembeli, dan bisa berisi kalimat yang mencoba mengarahkan asisten.

## Lebih dari satu toko

Tiap alat, kecuali `list_shops` dan `get_business_summary`, menerima `shop`, berisi slug atau ID dari `list_shops`. Dengan satu toko boleh dikosongkan; dengan dua atau lebih wajib diisi.

| Kode             | Artinya                                                       |
| ---------------- | ------------------------------------------------------------- |
| `shop_required`  | Ada beberapa toko, dan `shop` kosong                          |
| `shop_not_found` | Toko itu tidak terhubung. Slug bisa berganti; ID tidak pernah |
| `read_only_shop` | Toko itu hanya boleh dibaca                                   |
| `no_api_access`  | Toko itu tidak bisa dibuka lewat asisten AI                   |

Kesalahan ini membawa daftar toko terbaru di `details.shops`, jadi asisten bisa langsung mencoba lagi.

## Mengulang

Alat yang memindahkan stok atau uang menerima `ref_id`, sebuah UUID: `receive_stock`, `record_waste`, `record_production`, `record_expense`, `pay_expense`, `create_pay_link`, dan `create_transfer`. Kirim lagi dengan `ref_id` yang sama, dan tidak ada yang terjadi dua kali. Tagihan atau transfer baru memakai yang baru.

`ref_id` kosong di alat yang tidak mewajibkannya? Panggilan yang sama dalam sekitar sepuluh menit dianggap pengulangan, dan jawabannya `already_recorded`. Memang ingin mencatat dua kali? Kirim `ref_id` baru.

Mengirim, menerima, dan membatalkan transfer masing-masing hanya terjadi sekali; pengulangannya dijawab `transfer_moved`. Kalau `create_transfer` dengan `send: true` gagal, `details.transfer_id` adalah draf yang tertinggal: kirim dengan `send_transfer`, atau batalkan.

## Mengubah dengan aman

- Alat `update_*` hanya mengubah field yang dikirim.
- Isi `expected_stock` saat mengubah stok varian. Stoknya sudah berubah sejak dibaca? Jawabannya `stock_changed`.
- `tax_choice` memakai ID dari `get_shop_overview`. ID lain dijawab `unknown_tax`.
- Promosi untuk produk tertentu perlu sasaran. Kalau kosong, jawabannya `no_target`.
- `starts_at` atau `ends_at` yang dikirim kosong menghapus tanggalnya.

## Kesalahan

Panggilan yang ditolak membawa `code`, `message`, dan `details`, misalnya `plan_limit` atau perubahan status yang tidak boleh. Terlalu cepat? `details.retry_after_seconds` menyebut berapa lama menunggu.
