---
title: Uji coba
description: Coba situs Anda di toko sendiri, tanpa mengirim pesanan ke toko orang lain.
sidebar_position: 8
---

# Uji coba

Tidak ada mode uji coba terpisah. Pesanan yang Anda buat adalah pesanan sungguhan di toko itu.

- **Membaca katalog:** boleh memakai toko contoh kami, `https://bakery.sepetak.com/api/v1`.
- **Checkout:** pakai toko Anda sendiri. [Daftar gratis](https://sepetak.com/daftar), nyalakan toko online, tambahkan beberapa produk, lalu ganti alamatnya.

Toko contoh kami hanya memakai ongkir tetap dan bayar lewat WhatsApp, jadi ongkir otomatis dan cara bayar lain memang harus dicoba di toko sendiri.

## Membayar tanpa uang sungguhan

Nyalakan transfer manual di toko Anda. Buat pesanan, ketuk "Saya sudah bayar" di situs Anda, lalu konfirmasi sendiri di backoffice. QRIS dan virtual account hanya bisa dicoba dengan uang sungguhan; pakai barang yang murah.

## Yang perlu dicoba

| Lakukan                                           | Pastikan di situs Anda                         |
| ------------------------------------------------- | ---------------------------------------------- |
| Pesan barang dengan varian                        | Pembeli harus memilih dulu                     |
| Buka produk pre-order dengan stok 0               | Tetap bisa dibeli                              |
| Buka produk yang ditandai habis                   | Tombol beli mati, dan sebabnya tertulis        |
| Beli 1,25 kg                                      | `qty` yang dikirim 1250                        |
| Salah memasukkan kode                             | Pembeli bisa mencoba lagi atau minta kode baru |
| Biarkan draft lebih dari 30 menit                 | Draft dibuat lagi, keranjang tidak hilang      |
| Tekan tombol pesan dua kali                       | Pesanannya satu                                |
| Tutup halaman setelah memesan, lalu buka `/lacak` | Pesanannya masih bisa dilihat                  |
| Nyalakan libur toko                               | `message` tampil, katalog tetap terbuka        |
