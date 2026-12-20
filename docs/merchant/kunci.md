---
title: Buat kunci
description: Pemilik toko membuat kunci API di Pengaturan › Domain & API › Kunci API, memilih apa yang boleh dilihat, dan bisa mencabutnya kapan saja.
sidebar_position: 2
---

# Buat kunci

Hanya pemilik toko yang bisa membuat kunci. Kalau Anda pengembangnya, kirim halaman ini ke pemilik toko.

## Langkah

1. Di backoffice, buka **Pengaturan › Domain & API**, lalu cari **Kunci API**. Toko tanpa toko online: namanya **API & asisten AI**.
2. Ketuk **+ Tambah kunci API**.
3. Isi **Nama** dengan nama sistemnya, misalnya `ERP Gudang`. Buat satu kunci untuk tiap sistem, supaya bisa dihentikan sendiri-sendiri.
4. Punya lebih dari satu toko? Centang tokonya di **Toko yang dibuka**.
5. **Izin**: biarkan kosong kalau ragu. Bisa diubah nanti tanpa ganti kunci.
6. **Berlaku**: bawaannya 1 tahun.
7. Isi kata sandi Anda, lalu ketuk **Buat kunci**.
8. Salin kunci yang diawali `sak_`. Kunci ini hanya tampil sekali. **Info untuk pengembang** di bawahnya boleh dikirim lewat chat, dan bisa dibuka lagi nanti.

Akun yang masuk dengan Google perlu membuat kata sandi dulu.

## Izin

Setiap kunci bisa membaca pesanan, produk, stok, outlet, dan laporan penjualan. Nama kasir ikut di pesanan. Selain itu data staf tidak pernah bisa dibuka, begitu juga Saldo dan rekening.

### Boleh melihat juga

| Centang            | Nama di API        | Yang terbuka                                                                               |
| ------------------ | ------------------ | ------------------------------------------------------------------------------------------ |
| **Data pelanggan** | `customer_contact` | Nama, HP, email, alamat, titik peta, dan catatan pembeli. Centang hanya jika memang perlu. |
| **Harga modal**    | `cost`             | Harga modal produk dan laporan laba-rugi.                                                  |

Tanpa hak itu, field-nya tetap ada tetapi berisi `null`. `GET /key` menyebut hak mana yang menyala, jadi Anda tahu apakah `null` berarti kosong atau tidak diizinkan.

<!-- part:write -->

### Bisa mengubah

| Centang            | Nama di API      | Yang bisa                                                                     |
| ------------------ | ---------------- | ----------------------------------------------------------------------------- |
| **Stok**           | `write_stock`    | Menambah, mengurangi, dan menyamakan stok.                                    |
| **Harga & produk** | `write_products` | Mengubah harga, serta membuat dan mengubah produk dan fotonya.                |
| **Pesanan**        | `write_orders`   | Membuat pesanan, mengirim, menyelesaikan, dan membatalkan yang belum dibayar. |

Centang hanya yang dipakai sistem itu. Panggilan tanpa izinnya dijawab `403 right_required`. Harga yang diubah lewat kunci tercatat, harga lama dan barunya.

<!-- /part -->

### Menambah izin nanti

Hak baru ditambahkan setelah data disalin? Baca ulang sekali dari awal, tanpa cursor. Data lama yang tadinya `null` tidak dikirim ulang dengan sendirinya.

## Menyimpan kunci

- Simpan di server, misalnya sebagai environment variable. Jangan di aplikasi HP, halaman web, atau Git.
- Kirim kunci lewat pesan yang bisa terhapus sendiri, terpisah dari info lainnya.
- Bocor? Ketuk **Cabut** sekarang. Kunci langsung berhenti.

## Kapan kunci berhenti

| Kejadian                     | Kunci                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Masa berlaku habis           | Berhenti dan tidak bisa dihidupkan lagi. Ketuk **Perpanjang** sebelum tanggalnya. Sudah lewat? **Buat pengganti**. |
| Dicabut                      | Berhenti saat itu juga.                                                                                            |
| Pemilik mengganti kata sandi | Tetap jalan.                                                                                                       |
| Paket turun ke Gratis        | Berhenti sementara, `403 plan_required`. Jalan lagi setelah paket naik.                                            |
| Toko dinonaktifkan           | Berhenti sementara, `403 shop_suspended`.                                                                          |

Semua pemilik toko mendapat email saat kunci dibuat dan 7 hari sebelum berakhir.

## Ganti kunci tanpa berhenti

Dua kunci bisa jalan bersamaan. Buat kunci kedua, pasang di sistem Anda, pastikan **Terakhir dipakai** pada kunci baru bergerak, lalu cabut yang lama. Cursor yang sudah disimpan tetap berlaku dengan kunci baru.
