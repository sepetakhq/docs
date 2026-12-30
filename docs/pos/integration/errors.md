---
title: Kesalahan
description: Semua kode kesalahan API Integrasi, apa yang harus dilakukan, dan kapan boleh mengulang.
sidebar_position: 50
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

| Status dan kode        | Artinya                                                                                      | Yang harus dilakukan                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `400 bad_request`      | Parameter salah, kurang, atau tidak dikenal. Salah ketik juga ditolak, tidak diabaikan.      | Baca `details.reason`, perbaiki kodenya.                                                |
| `400 invalid_cursor`   | Cursor rusak, atau milik toko atau daftar lain.                                              | Mulai lagi tanpa cursor.                                                                |
| `401 invalid_key`      | Kunci tidak ada, salah, berakhir, atau dicabut.                                              | Berhenti dan minta kunci baru ke pemilik toko.                                          |
| `401 wrong_key_type`   | Kunci asisten AI (`spk_`).                                                                   | Pakai kunci API (`sak_`).                                                               |
| `403 browser_refused`  | Permintaan membawa header `Origin`, tanda dari halaman web.                                  | Panggil dari server.                                                                    |
| `403 plan_required`    | Paket toko belum termasuk API.                                                               | Berhenti dan beri tahu pemilik toko. Kunci dan cursor tetap berlaku setelah paket naik. |
| `403 shop_suspended`   | Toko sedang dinonaktifkan.                                                                   | Berhenti, coba lagi besok.                                                              |
| `403 right_required`   | Kunci tidak punya hak itu. `details.right` menyebut yang mana.                               | Pemilik toko menambahkannya pada kunci yang sama.                                       |
| `404 shop_not_found`   | Toko tidak ada di kunci ini.                                                                 | Ambil ID dari `GET /key`.                                                               |
| `404 not_found`        | Data dengan ID itu tidak ada di toko ini, atau alamatnya salah (`reason` `route_unknown`).   | Periksa ID dan alamatnya.                                                               |
| `404 outlet_not_found` | Outlet itu bukan milik toko ini, atau sudah dimatikan.                                       | Ambil ID dari `GET /shops/{shop}/outlets`.                                              |
| `429 rate_limited`     | Terlalu sering. `details.scope` menyebut batas yang mana ([Batas](/pos/integration/limits)). | Tunggu selama `Retry-After` detik, lalu ulangi.                                         |
| `500 internal`         | Gangguan di sisi kami.                                                                       | Ulangi dengan jeda.                                                                     |
| `503 unavailable`      | Server sibuk, atau permintaan lebih dari 20 detik.                                           | Ulangi dengan jeda.                                                                     |

## Saat mengubah data

| Status dan kode            | Artinya                                          | Yang harus dilakukan              |
| -------------------------- | ------------------------------------------------ | --------------------------------- |
| `413 too_large`            | Isi permintaan lebih dari 1 MB.                  | Bagi menjadi beberapa permintaan. |
| `415 unsupported_encoding` | Isi permintaan terkompresi (`Content-Encoding`). | Kirim ulang tanpa kompresi.       |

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
| `ingredient`                        | Bahan baku punya modal, tetapi tidak dijual: tanpa harga jual, dan tidak bisa ditandai habis                                     |
| `whole_product_only`                | Satu varian tidak bisa ditandai habis. Buat stoknya 0                                                                            |
| `no_recipe`                         | Produksi: produknya belum punya resep                                                                                            |
| `daily_stock`                       | Produksi: stok harian dicatat toko di daftar pagi                                                                                |
| `missing_line`                      | Menerima transfer: ada baris yang tidak disebut. `line_id` menyebut yang mana                                                    |
| `not_counted`                       | Stok produk ini tidak dihitung                                                                                                   |
| `bad_quantity`                      | `reason` menyebut sebabnya: `wrong_sign`, `zero`, `too_many_decimals`, `too_large`, `below_minimum`, atau `not_a_step`           |
| `quantity_too_large`                | Lebih dari 99 untuk satu barang dalam satu pesanan. Pecah pesanannya. Pesanan `paid` boleh lebih                                 |
| `modifiers_invalid`                 | Pilihan tambahannya salah. `reason`: `required` (belum dipilih), `too_many`, atau `unknown`. `group_name` menyebut pertanyaannya |
| `bad_modifier_quantity`             | Satu pilihan tambahan baru bisa satu kali per barang                                                                             |

### Stok, transfer, dan produksi

| Status dan kode                | Artinya                                                                                                     | Yang harus dilakukan                                                     |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `400 idempotency_key_required` | Header `Idempotency-Key` tidak ada.                                                                         | Isi dengan nomor dokumen Anda.                                           |
| `422 idempotency_key_reused`   | Nomor itu sudah dipakai untuk isi yang lain.                                                                | Pakai nomor baru untuk perubahan baru.                                   |
| `409 insufficient_stock`       | Outlet asal tidak punya cukup barang untuk transfer ini. `details.lines` menyebut barisnya dan `available`. | Kurangi jumlahnya, atau betulkan stoknya.                                |
| `409 transfer_moved`           | Transfernya sudah tidak di langkah itu, atau sudah diterima dengan jumlah lain.                             | Baca transfernya, lalu putuskan lagi.                                    |
| `409 production_old`           | Produksi hanya bisa dibatalkan di hari yang sama.                                                           | Betulkan dengan hitungan stok.                                           |
| `409 production_used`          | Sebagian hasilnya sudah terjual, dipakai, atau dikirim. `details.items` menyebutnya.                        | Betulkan dengan hitungan stok.                                           |
| `409 cursor_not_ready`         | `movements_cursor` masih di pembacaan pertama.                                                              | Baca sampai `has_more` `false`, tunggu beberapa detik, baca sekali lagi. |

### Produk

| Status dan kode         | Artinya                                                                                                                                                              | Yang harus dilakukan                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `409 sku_taken`         | SKU sudah dipakai. `details.product_id` menyebut produknya.                                                                                                          | Setelah percobaan yang jawabannya hilang: itu produk Anda. Selain itu, ganti SKU. |
| `409 confirm_needed`    | Ada yang tampak salah ketik: harga, total pesanan `paid`, atau promosi yang membuat barang gratis. Belum ada yang tersimpan. `message` dan `details` menjelaskannya. | Tunjukkan ke orang. Kalau memang benar, kirim lagi dengan `"confirm": true`.      |
| `409 plan_limit`        | Kapasitas paket toko penuh. `details` berisi `quota`, `used`, dan `max`.                                                                                             | Arsipkan produk, atau pemilik toko menaikkan paket.                               |
| `409 conflict`          | Ada yang mengubahnya di saat yang sama.                                                                                                                              | Baca lagi, lalu ulangi.                                                           |
| `409 unit_locked`       | Satuan tidak bisa diganti selama ada stok, resep, pesanan terbuka, atau transfer dan pesan barang yang belum selesai.                                                | Biarkan satuannya.                                                                |
| `409 recipes_off`       | Toko tidak menyalakan Resep & bahan baku.                                                                                                                            | Pemilik toko menyalakannya. Jangan kirim `ingredient`.                            |
| `409 ingredient_in_use` | Produk atau varian ini bahan sebuah resep. `details.products` menyebut produk jadinya.                                                                               | Ubah resepnya dulu.                                                               |
| `400 recipe_invalid`    | Resepnya salah, atau menghalangi perubahan ini. Saat mengirim resep, `details` menyebut `field`, `code`, dan `line` (dari 0).                                        | Perbaiki resepnya.                                                                |
| `400 image_url_refused` | Foto di `url` tidak bisa diambil. `details.reason` menyebut sebabnya.                                                                                                | Pakai alamat berkasnya langsung, bukan halaman berbagi.                           |
| `400 invalid_field`     | Field itu tidak bisa diisi untuk produk ini. `details.field` menyebutnya, `details.code` menyebut sebabnya.                                                          | Hilangkan field itu.                                                              |

### Varian, kategori, dan resep

| Status dan kode                 | Artinya                                                                                                              | Yang harus dilakukan                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `409 no_variants`               | Produknya tidak punya varian.                                                                                        | Tambah yang pertama di backoffice, atau buat produk baru. |
| `409 variant_exists`            | Varian dengan pilihan itu sudah ada, dengan SKU lain. `details.variant_id` menyebutnya.                              | Pakai varian itu.                                         |
| `409 variant_has_stock`         | Outlet masih punya stoknya, lebih atau kurang dari 0. `details.outlets` menyebutnya.                                 | Buat 0 di tiap outlet dulu.                               |
| `409 variant_in_orders`         | Ada pesanan terbuka dengan varian ini. `details.order_ids` menyebutnya.                                              | Tunggu selesai, atau batalkan.                            |
| `409 variant_in_transfer`       | Ada transfer yang belum diterima. `details.transfer_ids` menyebutnya.                                                | Terima atau batalkan transfernya.                         |
| `409 variant_in_purchase_order` | Ada di pesan barang yang belum diterima atau dibatalkan. `details.purchase_order_ids` menyebutnya, paling banyak 20. | Terima atau batalkan pesan barangnya.                     |
| `409 last_variant`              | Ini varian terakhir.                                                                                                 | Arsipkan produknya.                                       |
| `409 category_exists`           | Nama itu sudah dipakai kategori lain. `details.key` menyebutnya.                                                     | Pakai kategori itu, atau nama lain.                       |
| `409 category_in_use`           | Ada promosi untuk kategori ini, mungkin sudah diarsipkan. `details.promotions` menyebutnya.                          | Ganti kategori di promosinya dulu.                        |
| `409 stock_held`                | `at_sale` tidak bisa dinyalakan selama produknya punya stok.                                                         | Buat stoknya 0 dulu.                                      |

### Ubah pesanan

| Status dan kode       | Artinya                                                                                | Yang harus dilakukan                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `409 status_conflict` | Tidak bisa dari status sekarang. `details.status` menyebutnya.                         | Baca pesanannya, lalu putuskan lagi.                                                                     |
| `409 order_changed`   | Orang lain mengubah pesanan di saat yang sama.                                         | Baca lagi, lalu putuskan lagi.                                                                           |
| `422 awb_required`    | Pesanan ini dikirim, jadi perlu resi.                                                  | Isi `awb`.                                                                                               |
| `400 invalid_awb`     | Resi tidak sesuai bentuknya.                                                           | Tampilkan `message` ke orang yang mengetiknya.                                                           |
| `422 awb_not_used`    | Pembeli mengambil sendiri.                                                             | Hilangkan `awb`.                                                                                         |
| `409 pay_at_kasir`    | Pesanan Kasir belum dibayar.                                                           | Kasir menerima uangnya, atau `pay` untuk pesanan buatan API.                                             |
| `409 order_paid`      | Sudah dibayar di toko atau lewat Sepetak, mungkin saat Anda memanggil.                 | Pemilik toko mengurusnya di backoffice. Yang pembayarannya dicatat lewat API bisa Anda batalkan sendiri. |
| `409 deposit_paid`    | DP sudah masuk, mungkin saat Anda membatalkan. Pesanan tetap terbuka.                  | Toko membatalkan di backoffice.                                                                          |
| `409 payment_open`    | Pembeli masih membuka QR atau virtual account yang bisa dibayar.                       | Coba lagi setelah habis waktunya, atau toko mengurusnya di backoffice.                                   |
| `409 payment_claimed` | Pembeli bilang sudah transfer.                                                         | Orang toko mengecek rekening dulu.                                                                       |
| `409 void_required`   | Pesanan meja.                                                                          | Dibatalkan di Kasir.                                                                                     |
| `409 has_bills`       | Barangnya ada di tagihan meja yang sedang atau sudah dibayar.                          | Dibatalkan di Kasir.                                                                                     |
| `409 month_closed`    | Pesanannya dibayar bulan lalu, dan pajaknya mungkin sudah dilaporkan.                  | Catat pengembaliannya di sistem Anda.                                                                    |
| `409 amount_mismatch` | Uang yang masuk bukan jumlah pesanan ini. `details.expected` menyebut yang seharusnya. | Jangan dipaksa. Minta orang memeriksa mutasinya.                                                         |
| `409 not_a_transfer`  | Pembeli tidak memilih transfer yang dicek toko.                                        | Biarkan. Pembayaran lain terkonfirmasi sendiri.                                                          |
| `409 no_pay_link`     | Pesanan ini tidak dibuat dengan link bayar.                                            | Pembeli membayar di Kasir.                                                                               |

### Buat pesanan

| Status dan kode            | Artinya                                                                                                            | Yang harus dilakukan                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `409 price_changed`        | Totalnya bukan `expected_total`. `details.total` menyebut yang benar.                                              | Tanyakan lagi ke pembeli, lalu kirim dengan total baru. Pada `paid`: perbaiki baris, potongan, atau pajaknya. |
| `409 items_unavailable`    | Ada barang yang tidak bisa dijual sekarang. `details.lines` menyebut barisnya, `code`, dan `available`.            | Tawarkan yang lain, hitung lagi.                                                                              |
| `409 external_id_used`     | Nomor itu sudah dipakai untuk isi yang lain. `details.order_id` atau `details.reservation_id` menyebutnya.         | Pakai nomor baru.                                                                                             |
| `409 store_closed`         | Toko sedang libur, atau libur di hari reservasinya. `details.closed_until` menyebut sampai kapan, kalau diketahui. | Beri tahu pembeli.                                                                                            |
| `409 orders_paused`        | Komputer Kasir outlet mati atau tanpa internet.                                                                    | Kirim permintaan yang sama nanti.                                                                             |
| `409 kasir_off`            | Kasir dimatikan.                                                                                                   | Pemilik toko menyalakannya.                                                                                   |
| `409 kitchen_off`          | Layar Pesanan dimatikan.                                                                                           | Pemilik toko menyalakannya.                                                                                   |
| `409 pickup_off`           | Ambil nanti dimatikan, di Fitur toko atau di outlet itu.                                                           | Pemilik toko menyalakannya.                                                                                   |
| `409 pay_link_off`         | Link bayar dimatikan.                                                                                              | Pemilik toko menyalakannya, atau pakai `at_pickup`.                                                           |
| `409 no_online_method`     | Toko belum punya pembayaran online.                                                                                | Pakai `at_pickup`.                                                                                            |
| `422 customer_required`    | Nama kosong, atau HP kosong pada `at_pickup` dan pada pesanan `paid` yang masih harus diambil.                     | Lengkapi `customer`.                                                                                          |
| `422 invalid_email`        | Email tidak benar.                                                                                                 | Perbaiki, atau hilangkan.                                                                                     |
| `422 nothing_to_pay`       | Totalnya 0.                                                                                                        | Buat di Kasir.                                                                                                |
| `422 amount_out_of_range`  | Tidak ada metode online untuk total ini. `details.min` menyebut batas bawahnya.                                    | Pakai `at_pickup`.                                                                                            |
| `422 deposit_invalid`      | DP harus di bawah total.                                                                                           | Kecilkan `deposit`.                                                                                           |
| `422 deposit_out_of_range` | DP atau sisanya terlalu kecil untuk metode online.                                                                 | Sesuaikan menurut `details.min`.                                                                              |
| `409 too_many_open_orders` | Sudah ada 200 pesanan buatan API yang belum dibayar. Menunggu tidak menolong.                                      | Batalkan yang tidak jadi.                                                                                     |
| `409 pay_link_unavailable` | Link bayar bermasalah di sisi kami. Mengulang tidak menolong.                                                      | [Hubungi kami](/pos/integration/help), atau pakai `at_pickup`.                                                |
| `409 voucher_refused`      | `voucher_code` tidak berlaku untuk pesanan ini. `details.reason` menyebut sebabnya.                                | Beri tahu pembeli, lalu kirim tanpa kodenya.                                                                  |
| `400 unknown_app`          | Aplikasi itu tidak ada di toko. `details.apps` menyebut yang ada.                                                  | Pakai ID yang ada, atau pemilik toko menambahkannya.                                                          |
| `409 kitchen_unreachable`  | Outlet memakai Komputer kasir, yang tidak bisa menampilkan pesanan ini di dapur.                                   | Beri tahu dapur, lalu kirim dengan `"collected": true`.                                                       |

### Meja dan reservasi

| Status dan kode        | Artinya                                                                            | Yang harus dilakukan                                 |
| ---------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `404 table_not_found`  | Mejanya tidak ada, dimatikan, atau di outlet lain.                                 | Ambil ID dari `GET /shops/{shop}/tables`.            |
| `409 table_taken`      | Meja itu sudah dipesan pada jam itu. `details` menyebut `starts_at` dan `ends_at`. | Pilih meja atau jam lain, atau hilangkan `table_id`. |
| `409 tables_off`       | Meja dimatikan, di toko atau di outlet itu.                                        | Pemilik toko menyalakannya.                          |
| `409 reservations_off` | Reservasi dimatikan, di toko atau di outlet itu.                                   | Pemilik toko menyalakannya.                          |

### Promosi dan poin

| Status dan kode           | Artinya                                                                                                        | Yang harus dilakukan         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `409 code_taken`          | Kode itu dipakai promosi lain. `details.promotion_id` menyebutnya, `details.archived` apakah sudah diarsipkan. | Pakai kode lain.             |
| `409 too_many_promotions` | Sudah ada 200 promosi dan voucher yang belum diarsipkan.                                                       | Arsipkan yang sudah selesai. |
| `409 loyalty_off`         | Toko tidak menyalakan poin.                                                                                    | Pemilik toko menyalakannya.  |
| `409 points_short`        | Pelanggan punya lebih sedikit poin. `details.points` menyebutnya.                                              | Kurangi angkanya.            |

### Pengeluaran

| Status dan kode          | Artinya                                                                      | Yang harus dilakukan                 |
| ------------------------ | ---------------------------------------------------------------------------- | ------------------------------------ |
| `409 expense_locked`     | Dibuat oleh barang masuk atau laci kas. `details.source` menyebut yang mana. | Ubah di backoffice.                  |
| `409 expense_payroll`    | Pengeluaran ini gaji yang sudah dibayar.                                     | Ubah lewat gajinya di backoffice.    |
| `409 expense_deleted`    | Pengeluarannya sudah dihapus.                                                | Kembalikan dulu.                     |
| `409 expense_overpaid`   | Lebih dari sisa utangnya. `details.remaining` menyebutnya.                   | Kirim paling banyak sebesar sisanya. |
| `409 expense_below_paid` | `amount` di bawah yang sudah dibayar. `details.paid` menyebutnya.            | Batalkan catatan pembayarannya dulu. |

### Laporan dan kru

| Status dan kode        | Artinya                                                      | Yang harus dilakukan                     |
| ---------------------- | ------------------------------------------------------------ | ---------------------------------------- |
| `400 report_too_large` | Barisnya lebih dari `details.max`. Tidak dipotong diam-diam. | Kurangi harinya, atau pilih satu outlet. |
| `409 attendance_off`   | Absensi dimatikan. Ini bukan daftar kosong.                  | Simpan salinan Anda.                     |
| `409 commission_off`   | Komisi dimatikan. Ini bukan laporan kosong.                  | Simpan salinan Anda.                     |

## Mengulang

Ulangi hanya untuk `429`, `5xx`, dan koneksi yang putus. Kesalahan 4xx lain akan dijawab sama lagi.

1. Ada `Retry-After`? Tunggu selama itu.
2. Tidak ada? Tunggu 2, 4, 8, 16, lalu 32 detik.
3. Masih gagal? Berhenti dan biarkan jadwal berikutnya mencoba. Cursor Anda belum maju, jadi tidak ada data yang hilang.

Mengulang selalu aman kalau isinya sama persis: stok, transfer, produksi, pengeluaran, promosi, dan poin dijaga `Idempotency-Key`, pesanan dan reservasi baru dijaga `external_id`, produk dan varian baru dijaga `sku`. Sisanya tidak mengubah apa pun untuk kedua kalinya.

`sinkron.py` dan `sinkron.php` di [Salin penjualan](/pos/integration/sales) sudah melakukannya.

Jawaban yang bukan JSON berarti permintaan belum sampai ke API, misalnya ditahan di jaringan. Perlakukan seperti `503`, dan [hubungi kami](/pos/integration/help) kalau terus terjadi.

Setiap jawaban membawa `X-Request-Id`. Simpan di log Anda.
