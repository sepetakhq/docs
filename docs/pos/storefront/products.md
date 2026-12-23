---
title: Produk
description: Kapan tombol beli menyala, cara membaca pre-order dan stok tanpa batas, varian, harga coret, dan barang per kg.
sidebar_position: 4
---

# Produk

## Bisa dibeli atau tidak

**Baca `availability`. Jangan menghitung sendiri dari `stock`.** Server sudah memeriksa stok, jadwal jual, dan tanda habis dari toko.

| `availability` | Tampilkan                          |
| -------------- | ---------------------------------- |
| `available`    | Tombol beli                        |
| `scheduled`    | "Dijual mulai …", dari `sell_from` |
| `ended`        | Penjualan sudah berakhir           |
| `sold_out`     | Habis                              |

`sold_out` bernilai `true` untuk `ended` dan `sold_out`. `sell_from` dan `sell_until` hanya untuk ditampilkan; tidak ada kalau produknya tidak berjadwal.

### Saat stok tidak berarti apa-apa

- **Pre-order** (`preorder: true`): dibuat setelah dipesan. `preorder_lead_days` adalah lamanya dalam hari setelah dibayar; `0` berarti toko tidak menjanjikan waktu.
- **Stok tanpa batas** (`unlimited_stock: true`): dijual tanpa dihitung.

Untuk keduanya abaikan `stock`, juga saat isinya 0.

## Varian

`has_variants: true` berarti pembeli harus memilih dulu di halaman produk.

- `price` adalah harga varian termurah dan `price_max` yang termahal. Kalau berbeda, tulis "mulai Rp …".
- `stock` adalah jumlah semua variannya.
- `GET /products/{slug}` memberi `options` dan `variants[]`. Tiap varian punya `price`, `stock`, dan `sold_out` sendiri. Jadwal jual hanya ada di `availability` produknya, jadi periksa keduanya.
- Kirim `variant_id` di keranjang. Tanpa itu, draft dijawab `409 unavailable`.

## Harga coret

`price` adalah yang dibayar sekarang. `compare_at_price` adalah harga sebelum diskon, dan `0` kalau tidak ada diskon.

## Barang per kg, liter, atau meter

Sejak versi `2026-10-20`. `unit` menyebut satuannya, dan `price` adalah harga per satuan itu. **`qty` dan `stock` memakai satuan kecilnya**: gram, mililiter, atau sentimeter.

| Pembeli memilih             | Kirim       | Harga       |
| --------------------------- | ----------- | ----------- |
| 1,25 kg tomat, Rp 12.500/kg | `qty: 1250` | 15625       |
| 2 roti (`pcs`)              | `qty: 2`    | 2 × `price` |

- `qty` paling sedikit `qty_min` dan harus kelipatan `qty_step`. Yang lain dijawab `422 qty_step`.
- Paling banyak 99 satuan jual untuk satu produk atau varian. Lebih dari 99 `pcs` dijawab `400 bad_request`.
- Tampilkan `1250` sebagai "1,25 kg", jangan sebagai jumlah.
- Versi sebelumnya tidak menyebut satuan, sehingga `qty: 1` berarti satu gram. Keranjang seperti itu ditolak dengan `422 unit_needs_update`.

## Yang tidak dijual online

Pilihan tambahan seperti topping dan tingkat gula hanya ditanyakan di Kasir dan pesanan meja. API Toko Online tidak mengirimkannya, dan produknya terjual tanpa pilihan itu. Perlu pilihan di pesanan online? Jadikan varian.

Berikutnya: [Pengiriman](/pos/storefront/shipping).
