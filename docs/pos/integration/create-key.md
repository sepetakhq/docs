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

Setiap kunci bisa membaca pesanan, produk, stok, transfer, promosi, reservasi, pengaturan toko, dan laporan penjualan. Nama kasir ikut di pesanan, dan nama pemberi diskon ikut di laporan koreksi. Nomor rekening, PIN, dan gaji per orang tidak pernah bisa dibuka.

### Boleh melihat juga

| Centang                    | Nama di API        | Yang terbuka                                                                                                                                                                                               |
| -------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data pelanggan**         | `customer_contact` | Nama, HP, email, alamat, titik peta, dan catatan pembeli. Juga catatan pemasok dan pesan barang. Centang hanya jika memang perlu.                                                                          |
| **Harga modal & resep**    | `cost`             | Harga modal dan resep produk, harga beli di pesan barang, dan laporan laba-rugi.                                                                                                                           |
| **Keuangan**               | `finance`          | [Pengeluaran](/pos/integration/expenses), [shift kasir, Saldo, dan penarikan](/pos/integration/bank-matching). Gaji ikut terlihat sebagai satu jumlah di pengeluaran, tanpa nama. Tidak bisa menarik uang. |
| **Data kru**               | `staff`            | [Nama, peran, absensi, jadwal, dan komisi](/pos/integration/attendance). Beri tahu kru kalau datanya dikirim ke sistem lain.                                                                               |
| **Pemasok & pesan barang** | `purchases`        | [Pemasok dan pesan barang](/pos/integration/purchases). Kunci lama belum punya hak ini.                                                                                                                    |

Tanpa hak **Data pelanggan** atau **Harga modal & resep**, field-nya tetap ada tetapi berisi `null`. `code` promosi dan `voucher_code` pesanan berisi `null` tanpa **Promo & poin**. Daftar keuangan, kru, dan pemasok dijawab `403 right_required`. `GET /key` menyebut hak mana yang menyala, jadi Anda tahu apakah `null` berarti kosong atau tidak diizinkan.

### Bisa mengubah

| Centang                  | Nama di API        | Yang bisa                                                                                                                                               |
| ------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stok**                 | `write_stock`      | Menambah, mengurangi, dan menyamakan stok, menandai habis, mengirim ke outlet lain, dan mencatat produksi.                                              |
| **Harga & produk**       | `write_products`   | Mengubah harga, serta membuat dan mengubah produk, varian, topping, kategori, dan foto.                                                                 |
| **Pesanan**              | `write_orders`     | Membuat pesanan, pesanan meja, reservasi, dan pelanggan. Mengirim, menyelesaikan, dan membatalkan yang belum dibayar.                                   |
| **Pembayaran dari luar** | `write_payments`   | [Mencatat uang yang diterima di luar Sepetak](/pos/integration/outside-orders), membatalkannya, dan mengonfirmasi transfer.                             |
| **Promo & poin**         | `write_promotions` | [Membuat dan mengubah promosi dan voucher](/pos/integration/promotions), melihat kodenya, serta [memberi dan mengurangi poin](/pos/integration/points). |
| **Pengeluaran**          | `write_expenses`   | [Mencatat dan mengubah pengeluaran](/pos/integration/expenses). **Keuangan** ikut menyala.                                                              |
| **Libur & pengumuman**   | `write_shop`       | [Menutup dan membuka toko atau outlet](/pos/integration/holidays), dan mengubah pengumuman.                                                             |

Centang hanya yang dipakai sistem itu. Panggilan tanpa izinnya dijawab `403 right_required`. Beberapa panggilan perlu dua izin: mengirim resep perlu **Harga & produk** dan **Harga modal & resep**, menambah pelanggan atau mengganti HP di reservasi dan pesanan perlu **Pesanan** dan **Data pelanggan**. Harga yang diubah lewat kunci tercatat, harga lama dan barunya.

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
| Paket turun ke Gratis        | Tetap jalan, dengan batas 30 permintaan per menit.                                                                 |
| Toko dinonaktifkan           | Berhenti sementara, `403 shop_suspended`.                                                                          |

Semua pemilik toko mendapat email saat kunci dibuat dan 7 hari sebelum berakhir.

## Ganti kunci tanpa berhenti

Dua kunci bisa jalan bersamaan. Buat kunci kedua, pasang di sistem Anda, pastikan **Terakhir dipakai** pada kunci baru bergerak, lalu cabut yang lama. Cursor yang sudah disimpan tetap berlaku dengan kunci baru.
