---
title: Daftar alat
description: Semua alat MCP Sepetak menurut pekerjaannya, dan mana yang meminta persetujuan dulu.
sidebar_position: 4
---

# Daftar alat

Asisten memilih alatnya sendiri. Daftar ini untuk melihat apa yang bisa diminta, dan untuk yang membangun asisten sendiri. **Baca** tersedia di kedua akses; **Ubah** hanya dengan **Baca & ubah**.

Tanda ⚠ berarti alat itu menimpa atau menghapus sesuatu. Banyak aplikasi meminta persetujuan Anda dulu sebelum menjalankannya.

## Toko dan ringkasan

| Alat                   | Untuk                                                     | Akses |
| ---------------------- | --------------------------------------------------------- | ----- |
| `list_shops`           | Toko yang terhubung dan aksesnya                          | Baca  |
| `get_business_summary` | Ringkasan semua toko sekaligus                            | Baca  |
| `get_shop_overview`    | Paket, cara bayar, kurir, pengumuman, dan pajak satu toko | Baca  |
| `list_outlets`         | Outlet, zona waktu, jam buka, dan pajaknya                | Baca  |
| `set_announcement`     | Pengumuman di toko online                                 | Ubah  |

## Produk

| Alat                                                         | Untuk                                                                       | Akses  |
| ------------------------------------------------------------ | --------------------------------------------------------------------------- | ------ |
| `list_products`, `get_product`                               | Mencari dan membaca produk, juga menurut kode                               | Baca   |
| `list_categories`                                            | Kategori                                                                    | Baca   |
| `create_product`, `create_products`                          | Produk baru, satu atau [sampai 20](/pos/ai/products#menambah-banyak-produk) | Ubah   |
| `update_product`, `update_variant`                           | Mengubah yang dikirim saja, satu produk atau satu varian                    | Ubah ⚠ |
| `change_prices`                                              | [Banyak harga](/pos/ai/products#mengubah-banyak-harga), dengan pratinjau    | Ubah ⚠ |
| `set_variants`, `set_product_choices`                        | Mengganti semua varian, atau semua pilihan tambahan                         | Ubah ⚠ |
| `duplicate_product`                                          | Menyalin produk                                                             | Ubah   |
| `archive_product`                                            | Mengarsipkan                                                                | Ubah ⚠ |
| `restore_product`                                            | Mengembalikan yang diarsipkan                                               | Ubah   |
| `open_photo_box`, `create_photo_upload`, `add_product_photo` | [Foto produk](/pos/ai/products#foto-produk)                                 | Ubah   |
| `create_category`                                            | Kategori baru                                                               | Ubah   |
| `update_category`, `delete_category`                         | Mengubah atau menghapus kategori                                            | Ubah ⚠ |

## Stok

| Alat                                                   | Untuk                                                                                                       | Akses  |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------ |
| `get_stock`, `list_low_stock`                          | Stok per outlet, dan yang hampir habis                                                                      | Baca   |
| `get_stock_history`                                    | Barang masuk dan keluar                                                                                     | Baca   |
| `get_daily_stock`                                      | Lembar **Stok hari ini** satu outlet                                                                        | Baca   |
| `list_transfers`                                       | 100 transfer antar-outlet terakhir                                                                          | Baca   |
| `list_productions`                                     | **Catat produksi** hari ini                                                                                 | Baca   |
| `receive_stock`                                        | Barang datang, juga untuk satu pesan barang. Harga belinya menjadi harga modal, dan `total` menjadi Belanja | Ubah   |
| `record_waste`                                         | Barang rusak atau hilang                                                                                    | Ubah   |
| `adjust_stock`                                         | Menetapkan jumlah stok                                                                                      | Ubah ⚠ |
| `create_transfer`, `send_transfer`, `receive_transfer` | Memindahkan atau meminta barang antar-outlet. Yang dikirim bisa kurang dari draf                            | Ubah   |
| `cancel_transfer`                                      | Membatalkan. Barang yang sudah dikirim kembali ke pengirim                                                  | Ubah ⚠ |
| `set_recipe`                                           | Mengganti resep. Perlu **Resep & bahan baku**                                                               | Ubah ⚠ |
| `record_production`                                    | Mencatat produksi                                                                                           | Ubah   |
| `cancel_production`                                    | Membatalkan produksi hari ini, sebelum hasilnya terjual atau dipindah                                       | Ubah ⚠ |

## Pemasok & pesan barang

Perlu **Pemasok & pesan barang** menyala, kecuali `correct_received` untuk transfer. Membuat dan mengubah pesan barang juga perlu paket Tumbuh atau Skala.

| Alat                    | Untuk                                                         | Akses  |
| ----------------------- | ------------------------------------------------------------- | ------ |
| `list_suppliers`        | Pemasok, dan yang masih terutang                              | Baca   |
| `list_purchase_orders`  | Pesan barang                                                  | Baca   |
| `save_supplier`         | Menambah, mengubah, atau mengarsipkan pemasok                 | Ubah ⚠ |
| `create_purchase_order` | Membuat pesan barang                                          | Ubah   |
| `update_purchase_order` | Mengubah catatan atau barangnya                               | Ubah ⚠ |
| `cancel_purchase_order` | Membatalkan                                                   | Ubah ⚠ |
| `bill_purchase_order`   | Mengisi total nota pesan barang yang sudah diterima           | Ubah   |
| `correct_received`      | Membetulkan jumlah yang datang, di pesan barang atau transfer | Ubah ⚠ |

Pesan barang yang tersimpan berarti sudah dipesan. Asisten tidak mengirim apa pun ke pemasok: ia memberi Anda teks dan link WhatsApp untuk Anda kirim sendiri.

## Pesanan dan pelanggan

| Alat                                         | Untuk                                                           | Akses  |
| -------------------------------------------- | --------------------------------------------------------------- | ------ |
| `list_orders`, `get_order`                   | Pesanan online, Kasir, dan meja                                 | Baca   |
| `list_reservations`                          | Reservasi satu hari, atau sampai 31 hari                        | Baca   |
| `list_customers`, `get_customer`             | Pelanggan                                                       | Baca   |
| `create_pay_link`                            | Tagihan dengan link bayar, juga dengan DP. Perlu **Link bayar** | Ubah   |
| `ship_order`, `update_awb`, `complete_order` | Mengirim dengan resi, membetulkan resi, dan menyelesaikan       | Ubah   |
| `cancel_order`                               | Membatalkan yang belum dibayar sama sekali                      | Ubah ⚠ |
| `update_customer`                            | Nama pelanggan saja                                             | Ubah   |

## Promosi

| Alat                                                          | Untuk                                   | Akses  |
| ------------------------------------------------------------- | --------------------------------------- | ------ |
| `list_promotions`                                             | Promosi dan voucher                     | Baca   |
| `create_promotion`, `restore_promotion`, `reorder_promotions` | Membuat, mengembalikan, dan mengurutkan | Ubah   |
| `update_promotion`, `archive_promotion`                       | Mengubah atau mengarsipkan              | Ubah ⚠ |
| `get_loyalty_settings`                                        | Pengaturan poin. Hanya pemilik          | Baca   |

## Laporan dan uang

| Alat                                                           | Untuk                                                | Akses  |
| -------------------------------------------------------------- | ---------------------------------------------------- | ------ |
| `get_sales_summary`                                            | Penjualan dan produk terlaris                        | Baca   |
| `get_profit_report`, `get_tax_report`, `get_commission_report` | Laba-rugi, pajak, dan komisi                         | Baca   |
| `get_corrections_report`                                       | **Batal & diskon**, dan siapa yang menyetujuinya     | Baca   |
| `get_usage_report`                                             | **Pemakaian bahan**                                  | Baca   |
| `get_balance`, `list_balance_history`, `list_withdrawals`      | Saldo dan penarikan. Rekeningnya tidak pernah tampil | Baca   |
| `list_expenses`, `get_expense`                                 | Pengeluaran                                          | Baca   |
| `record_expense`, `pay_expense`, `restore_expense`             | Mencatat, membayar, dan mengembalikan                | Ubah   |
| `update_expense`, `delete_expense`                             | Mengubah atau menghapus                              | Ubah ⚠ |

Sebagian besar alat yang menimpa sesuatu menjawab isi lamanya di `previous`, jadi bisa dikembalikan. `adjust_stock`, `set_variants`, dan `update_category` tidak: minta asisten membaca isinya dulu.
