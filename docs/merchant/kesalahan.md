---
title: Kesalahan
description: Semua kode kesalahan API toko, apa yang harus dilakukan, dan kapan boleh mengulang.
sidebar_position: 30
---

# Kesalahan

Bentuknya selalu sama. Program Anda memeriksa status dan `code`. `message` untuk dibaca orang dan bisa berubah.

```json
{
  "error": {
    "code": "bad_request",
    "message": "Permintaan tidak sesuai dokumentasi API.",
    "details": {"reason": "unknown query parameter \"sku\""}
  }
}
```

`details.reason` menyebut sebabnya dalam bahasa Inggris, untuk pengembang.

| Status dan kode        | Artinya                                                                                    | Yang harus dilakukan                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `400 bad_request`      | Parameter salah, kurang, atau tidak dikenal. Salah ketik juga ditolak, tidak diabaikan.    | Baca `details.reason`, perbaiki kodenya.                                                |
| `400 invalid_cursor`   | Cursor rusak, atau milik toko atau daftar lain.                                            | Mulai lagi tanpa cursor.                                                                |
| `401 invalid_key`      | Kunci tidak ada, salah, berakhir, atau dicabut.                                            | Berhenti dan minta kunci baru ke pemilik toko.                                          |
| `401 wrong_key_type`   | Kunci asisten AI (`spk_`).                                                                 | Pakai kunci API (`sak_`).                                                               |
| `403 browser_refused`  | Permintaan membawa header `Origin`, tanda dari halaman web.                                | Panggil dari server.                                                                    |
| `403 plan_required`    | Paket toko belum termasuk API.                                                             | Berhenti dan beri tahu pemilik toko. Kunci dan cursor tetap berlaku setelah paket naik. |
| `403 shop_suspended`   | Toko sedang dinonaktifkan.                                                                 | Berhenti, coba lagi besok.                                                              |
| `403 right_required`   | Kunci tidak punya hak itu. `details.right` menyebut yang mana.                             | Pemilik toko menambahkannya pada kunci yang sama.                                       |
| `404 shop_not_found`   | Toko tidak ada di kunci ini.                                                               | Ambil ID dari `GET /key`.                                                               |
| `404 not_found`        | Data dengan ID itu tidak ada di toko ini, atau alamatnya salah (`reason` `route_unknown`). | Periksa ID dan alamatnya.                                                               |
| `404 outlet_not_found` | Outlet itu bukan milik toko ini, atau sudah dimatikan.                                     | Ambil ID dari `GET /shops/{shop}/outlets`.                                              |
| `429 rate_limited`     | Terlalu sering. `details.scope` menyebut batas yang mana ([Batas](/merchant/batas)).       | Tunggu selama `Retry-After` detik, lalu ulangi.                                         |
| `500 internal`         | Gangguan di sisi kami.                                                                     | Ulangi dengan jeda.                                                                     |
| `503 unavailable`      | Server sibuk, atau permintaan lebih dari 20 detik.                                         | Ulangi dengan jeda.                                                                     |

<!-- part:write -->

## Saat mengubah data

| Status dan kode | Artinya                         | Yang harus dilakukan              |
| --------------- | ------------------------------- | --------------------------------- |
| `413 too_large` | Isi permintaan lebih dari 1 MB. | Bagi menjadi beberapa permintaan. |

<!-- /part -->

<!-- part:stock|products|create -->

### Baris yang ditolak

| Status dan kode     | Artinya                                         | Yang harus dilakukan                                     |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| `400 invalid_lines` | Ada baris yang salah. Tidak ada yang tersimpan. | Perbaiki baris di `details.lines`, kirim ulang semuanya. |

Tiap baris di `details.lines` punya `index` (dari 0) dan `code`:

| `code`                              | Artinya                                                                                                                          |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `bad_item`                          | Isi `sku` atau `product_id`, jangan keduanya                                                                                     |
| `unknown_item`                      | Tidak ada di toko ini. `archived` `true`: kodenya di produk yang diarsipkan                                                      |
| `sku_ambiguous`                     | Dua barang memakai kode itu. Pakai ID                                                                                            |
| `variant_required`                  | Produknya punya varian. Sebutkan yang mana                                                                                       |
| `duplicate_item`                    | Barangnya sudah ada di baris lain                                                                                                |
| `bad_price`, `bad_cost`, `bad_note` | Angkanya tidak bisa dipakai                                                                                                      |
| `nothing_to_set`                    | Baris harga tanpa `price` dan `cost`                                                                                             |
| `recipe_cost`                       | Modalnya mengikuti bahan resepnya                                                                                                |
| `ingredient`                        | Bahan baku punya modal, tetapi tidak punya harga jual                                                                            |
| `not_counted`                       | Stok produk ini tidak dihitung                                                                                                   |
| `bad_quantity`                      | `reason` menyebut sebabnya: `wrong_sign`, `zero`, `too_many_decimals`, `too_large`, `below_minimum`, atau `not_a_step`           |
| `quantity_too_large`                | Lebih dari 99 untuk satu barang dalam satu pesanan. Pecah pesanannya                                                             |
| `modifiers_invalid`                 | Pilihan tambahannya salah. `reason`: `required` (belum dipilih), `too_many`, atau `unknown`. `group_name` menyebut pertanyaannya |
| `bad_modifier_quantity`             | Satu pilihan tambahan baru bisa satu kali per barang                                                                             |

<!-- /part -->

<!-- part:stock -->

### Stok

| Status dan kode                | Artinya                                        | Yang harus dilakukan                                                     |
| ------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------ |
| `400 idempotency_key_required` | Header `Idempotency-Key` tidak ada.            | Isi dengan nomor dokumen Anda.                                           |
| `422 idempotency_key_reused`   | Nomor itu sudah dipakai untuk isi yang lain.   | Pakai nomor baru untuk perubahan baru.                                   |
| `409 cursor_not_ready`         | `movements_cursor` masih di pembacaan pertama. | Baca sampai `has_more` `false`, tunggu beberapa detik, baca sekali lagi. |

<!-- /part -->

<!-- part:products -->

### Produk

| Status dan kode         | Artinya                                                                                                     | Yang harus dilakukan                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `409 sku_taken`         | SKU sudah dipakai. `details.product_id` menyebut produknya.                                                 | Setelah percobaan yang jawabannya hilang: itu produk Anda. Selain itu, ganti SKU. |
| `409 confirm_needed`    | Ada harga yang tampak salah ketik. Belum ada yang tersimpan. `details.items` berisi pertanyaannya.          | Cek harganya. Kalau benar, kirim lagi dengan `"confirm": true`.                   |
| `409 plan_limit`        | Kapasitas paket toko penuh. `details` berisi `quota`, `used`, dan `max`.                                    | Arsipkan produk, atau pemilik toko menaikkan paket.                               |
| `409 conflict`          | Ada yang mengubahnya di saat yang sama.                                                                     | Baca lagi, lalu ulangi.                                                           |
| `409 unit_locked`       | Satuan tidak bisa diganti selama masih ada stok, pesanan terbuka, atau resep.                               | Biarkan satuannya.                                                                |
| `409 recipes_off`       | Toko tidak menyalakan Resep & bahan baku.                                                                   | Jangan kirim `ingredient`.                                                        |
| `409 ingredient_in_use` | Produk ini bahan sebuah resep. `details.products` menyebut produk jadinya.                                  | Ubah resepnya di backoffice dulu.                                                 |
| `400 recipe_invalid`    | Resep produk menghalangi perubahan ini.                                                                     | Ubah di backoffice.                                                               |
| `400 invalid_field`     | Field itu tidak bisa diisi untuk produk ini. `details.field` menyebutnya, `details.code` menyebut sebabnya. | Hilangkan field itu.                                                              |

<!-- /part -->

<!-- part:orders -->

### Ubah pesanan

| Status dan kode       | Artinya                                                               | Yang harus dilakukan                                                   |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `409 status_conflict` | Tidak bisa dari status sekarang. `details.status` menyebutnya.        | Baca pesanannya, lalu putuskan lagi.                                   |
| `409 order_changed`   | Orang lain mengubah pesanan di saat yang sama.                        | Baca lagi, lalu putuskan lagi.                                         |
| `422 awb_required`    | Pesanan ini dikirim, jadi perlu resi.                                 | Isi `awb`.                                                             |
| `400 invalid_awb`     | Resi tidak sesuai bentuknya.                                          | Tampilkan `message` ke orang yang mengetiknya.                         |
| `422 awb_not_used`    | Pembeli mengambil sendiri.                                            | Hilangkan `awb`.                                                       |
| `409 pay_at_kasir`    | Pesanan Kasir yang belum dibayar selesai dengan dibayar.              | Kasir yang menerima uangnya.                                           |
| `409 order_paid`      | Sudah dibayar, mungkin saat Anda membatalkan.                         | Pemilik toko membatalkan di backoffice.                                |
| `409 deposit_paid`    | DP sudah masuk, mungkin saat Anda membatalkan. Pesanan tetap terbuka. | Toko membatalkan di backoffice.                                        |
| `409 payment_open`    | Pembeli masih membuka QR atau virtual account yang bisa dibayar.      | Coba lagi setelah habis waktunya, atau toko membatalkan di backoffice. |
| `409 payment_claimed` | Pembeli bilang sudah transfer.                                        | Orang toko mengecek rekening dulu.                                     |
| `409 void_required`   | Pesanan meja.                                                         | Dibatalkan di Kasir.                                                   |
| `409 has_bills`       | Barangnya ada di tagihan meja yang sedang atau sudah dibayar.         | Dibatalkan di Kasir.                                                   |

<!-- /part -->

<!-- part:create -->

### Buat pesanan

| Status dan kode            | Artinya                                                                                                 | Yang harus dilakukan                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `409 price_changed`        | Totalnya bukan `expected_total`. `details.total` menyebut yang baru.                                    | Tanyakan lagi ke pembeli, lalu kirim dengan total baru.    |
| `409 items_unavailable`    | Ada barang yang tidak bisa dijual sekarang. `details.lines` menyebut barisnya, `code`, dan `available`. | Tawarkan yang lain, hitung lagi.                           |
| `409 external_id_used`     | Nomor itu sudah dipakai untuk isi yang lain. `details.order_id` menyebut pesanannya.                    | Pakai nomor baru.                                          |
| `409 store_closed`         | Toko sedang libur. `details.closed_until` menyebut sampai kapan, kalau diketahui.                       | Beri tahu pembeli.                                         |
| `409 orders_paused`        | Komputer Kasir outlet mati atau tanpa internet.                                                         | Kirim permintaan yang sama nanti.                          |
| `409 kasir_off`            | Kasir dimatikan.                                                                                        | Pemilik toko menyalakannya.                                |
| `409 kitchen_off`          | Layar Pesanan dimatikan.                                                                                | Pemilik toko menyalakannya.                                |
| `409 pickup_off`           | Ambil nanti dimatikan.                                                                                  | Pemilik toko menyalakannya.                                |
| `409 pay_link_off`         | Link bayar dimatikan.                                                                                   | Pemilik toko menyalakannya, atau pakai `at_pickup`.        |
| `409 no_online_method`     | Toko belum punya pembayaran online.                                                                     | Pakai `at_pickup`.                                         |
| `422 customer_required`    | Nama kosong, atau HP kosong pada `at_pickup`.                                                           | Lengkapi `customer`.                                       |
| `422 invalid_email`        | Email tidak benar.                                                                                      | Perbaiki, atau hilangkan.                                  |
| `422 nothing_to_pay`       | Totalnya 0.                                                                                             | Buat di Kasir.                                             |
| `422 amount_out_of_range`  | Tidak ada metode online untuk total ini. `details.min` menyebut batas bawahnya.                         | Pakai `at_pickup`.                                         |
| `422 deposit_invalid`      | DP harus di bawah total.                                                                                | Kecilkan `deposit`.                                        |
| `422 deposit_out_of_range` | DP atau sisanya terlalu kecil untuk metode online.                                                      | Sesuaikan menurut `details.min`.                           |
| `409 too_many_open_orders` | Sudah ada 200 pesanan buatan API yang belum dibayar. Menunggu tidak menolong.                           | Batalkan yang tidak jadi.                                  |
| `409 pay_link_unavailable` | Link bayar bermasalah di sisi kami. Mengulang tidak menolong.                                           | [Hubungi kami](/merchant/bantuan), atau pakai `at_pickup`. |

<!-- /part -->

## Mengulang

Ulangi hanya untuk `429`, `5xx`, dan koneksi yang putus. Kesalahan 4xx lain akan dijawab sama lagi.

1. Ada `Retry-After`? Tunggu selama itu.
2. Tidak ada? Tunggu 2, 4, 8, 16, lalu 32 detik.
3. Masih gagal? Berhenti dan biarkan jadwal berikutnya mencoba. Cursor Anda belum maju, jadi tidak ada data yang hilang.

<!-- part:!write -->

Semua panggilan di API ini hanya membaca, jadi mengulang selalu aman.

<!-- /part -->

<!-- part:write -->

Mengulang selalu aman kalau isinya sama persis: stok dijaga `Idempotency-Key`, pesanan baru dijaga `external_id`, produk baru dijaga `sku`. Sisanya tidak mengubah apa pun untuk kedua kalinya.

<!-- /part -->

`sinkron.py` dan `sinkron.php` di [Salin penjualan](/merchant/penjualan) sudah melakukannya.

Jawaban yang bukan JSON berarti permintaan belum sampai ke API, misalnya ditahan di jaringan. Perlakukan seperti `503`, dan [hubungi kami](/merchant/bantuan) kalau terus terjadi.

Setiap jawaban membawa `X-Request-Id`. Simpan di log Anda.
