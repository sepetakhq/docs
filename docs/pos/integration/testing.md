---
title: Uji coba
description: Uji integrasi di toko Anda sendiri dengan 30 hari paket Mula, lalu pindah ke toko klien.
sidebar_position: 4
---

# Uji coba

Tidak ada mode uji coba terpisah. Pakai toko Anda sendiri, dengan akun Anda sendiri.

1. Daftar di [sepetak.com/daftar](https://sepetak.com/daftar).
2. Kirim email ke [halo@sepetak.com](mailto:halo@sepetak.com) berisi nama toko itu dan sistem yang akan dihubungkan. Kami membuka paket Mula selama 30 hari, gratis, supaya API-nya bisa dipakai.
3. Tambahkan beberapa produk, lalu [buat kunci](/pos/integration/create-key).

## Yang perlu dicoba

Integrasi biasanya salah di kejadian yang jarang. Buat sendiri semuanya di Kasir:

| Lakukan                                                                            | Pastikan di sistem Anda                               |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Jual tunai                                                                         | Penjualan masuk sekali, dan jurnalnya seimbang        |
| Batalkan penjualan itu                                                             | Jurnalnya dibalik, dan salinannya `cancelled`         |
| Matikan internet, jual, lalu sambungkan lagi                                       | Masuk di hari penjualannya, bukan hari datanya sampai |
| Buat link bayar dengan DP                                                          | Belum dihitung sebagai penjualan                      |
| Jalankan program dua kali berturut-turut                                           | Tidak ada yang berganda                               |
| Hentikan program di tengah jalan, lalu jalankan lagi                               | Lanjut tanpa ada yang hilang                          |
| Kirim [pesanan yang sudah dibayar](/pos/integration/outside-orders), lalu batalkan | Masuk dan keluar dari Laporan. Laci kas tidak berubah |
| Cabut kuncinya                                                                     | Program berhenti dan memberi tahu orang               |

QRIS tidak bisa dibayar pura-pura. Untuk pesanan online, nyalakan transfer manual dan konfirmasi sendiri.

## Menguji bot pesanan

Program bisa [menandai pesanan dibayar, siap, dan diambil](/pos/integration/edit-order#siap-dan-diambil). Lakukan juga sekali dengan tangan, supaya Anda melihat yang dilihat kasir:

1. Nyalakan **Kasir**, **Layar Pesanan**, dan **Ambil nanti** di Pengaturan › Fitur toko.
2. Buat pesanan `at_pickup` dari bot Anda.
3. Di **Layar Pesanan**, ketuk **Mulai kerjakan**, lalu **Siap**. `ready_at` terisi.
4. Di Kasir, tab **Ambil nanti**, ketuk **Bayar … & serahkan** dan terima tunai. `paid_at` dan `collected_at` terisi, `status` menjadi `completed`.
5. Buat satu lagi, lalu **Batalkan pesanan** dari ⋯. `status` menjadi `cancelled`.

Pembayaran lewat `link`, juga DP, hanya bisa dicoba dengan uang sungguhan. Pakai barang yang murah.

## Pindah ke toko klien

Minta pemilik toko membuat kunci.

Mulai dengan kunci tanpa **Bisa mengubah**. Semua yang Anda kirim ke toko sungguhan langsung berlaku, jadi tambahkan izinnya terakhir dan mulai dari satu barang.

Bandingkan satu minggu dengan [halaman Laporan](/pos/integration/sales#mencocokkan-dengan-laporan) sebelum dipakai untuk pembukuan.
