---
title: Laporan
description: Angka penjualan, laba-rugi, pajak, produk terlaris, pemakaian bahan, dan koreksi yang sama dengan halaman Laporan, sebagai JSON atau CSV.
sidebar_position: 12
---

# Laporan

Kalau yang Anda perlukan hanya angkanya, tidak perlu menyalin pesanan. Laporan ini dihitung oleh kode yang sama dengan halaman Laporan di backoffice.

| Alamat                                  | Sama dengan               | Hak                                                       |
| --------------------------------------- | ------------------------- | --------------------------------------------------------- |
| `GET /shops/{shop}/reports/sales`       | Laporan › Penjualan       | Tidak perlu                                               |
| `GET /shops/{shop}/reports/profit`      | Laporan › Laba-rugi       | **Harga modal & resep**                                   |
| `GET /shops/{shop}/reports/tax`         | Laporan › Pajak           | Tidak perlu                                               |
| `GET /shops/{shop}/reports/products`    | Laba-rugi › Per produk    | Tidak perlu; modal dan laba perlu **Harga modal & resep** |
| `GET /shops/{shop}/reports/corrections` | Laporan › Batal & diskon  | Tidak perlu                                               |
| `GET /shops/{shop}/reports/usage`       | Laporan › Pemakaian bahan | Tidak perlu                                               |
| `GET /shops/{shop}/reports/commission`  | Laporan komisi            | **Data kru**                                              |

`from` dan `to` wajib diisi, dengan bentuk `YYYY-MM-DD`, dan `to` ikut dihitung. Satu laporan memuat paling banyak 366 hari. Tambahkan `outlet_id` untuk satu outlet saja.

## Unduh CSV

```sh title="laporan.sh"
curl -s -o penjualan.csv \
  "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/reports/sales?from=2026-12-14&to=2026-12-20&format=csv" \
  -H "Authorization: Bearer $SEPETAK_KEY"
cat penjualan.csv
```

```csv
"from","to","order_count","sale_total","online_order_count","online_sale_total","in_store_order_count","in_store_sale_total","discount_amount"
"2026-12-14","2026-12-14",2,105050,0,0,2,105050,5000
"2026-12-15","2026-12-15",2,143000,0,0,2,143000,0
```

Berkasnya UTF-8 dengan pemisah koma dan titik untuk desimal. Di Excel berbahasa Indonesia, buka lewat **Data › From Text/CSV** supaya kolomnya terpisah.

CSV memuat satu tabel saja: per periode untuk penjualan, per outlet untuk laba-rugi, per hari dan outlet untuk pajak. Laporan lain satu baris per produk, bahan, koreksi, atau orang. JSON memuat semuanya, termasuk totalnya. Baca kolom menurut namanya, karena laporan pajak punya dua kolom untuk tiap pajak.

## Yang perlu diketahui

- **Hari yang lewat bisa berubah**, karena penjualan offline datang terlambat dan ada pembatalan. Ambil ulang beberapa hari terakhir, jangan hanya kemarin.
- Laporan penjualan bisa dikelompokkan dengan `interval`: `day`, `week`, `month`, atau `none`. Hari tanpa penjualan tidak muncul.
- DP baru dihitung saat pesanannya lunas. `deposits_held` menyebut DP yang sedang ditahan.
- Laporan pajak hanya memuat Kasir dan meja, tanpa pesanan online.
- Di laba-rugi, `gross_profit` dan `net_profit` bernilai `null` selama masih ada barang terjual tanpa harga modal. `missing_costs` menyebut barangnya.
- Laporan produk dan koreksi memuat paling banyak 5.000 baris. Lebih dari itu ditolak, `400 report_too_large`, tidak dipotong: kurangi harinya, atau pilih satu outlet.
- Koreksi menyebut siapa yang melakukannya (`staff_name`) dan siapa yang mengizinkan (`approver_name`). `reason` perlu izin **Data pelanggan**.
- `history_from` adalah batas riwayat paket toko. `from` di jawaban adalah hari pertama yang benar-benar dihitung, jadi bandingkan dengan yang Anda minta.
