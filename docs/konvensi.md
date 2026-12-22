---
title: Konvensi
description: Uang, jumlah barang, waktu, pengulangan, kesalahan paket, versi, dan istilah, dibandingkan untuk ketiga API.
sidebar_position: 2
---

# Konvensi

Yang sama dan yang berbeda di [API toko](/merchant), [Storefront API](/storefront), dan [MCP](/mcp).

## Jumlah barang

**Ini yang paling sering salah.** Contoh untuk 1,25 kg tomat:

| API        | Ditulis | Artinya                                                                                             |
| ---------- | ------- | --------------------------------------------------------------------------------------------------- |
| API toko   | `1.25`  | Satuan jual produk, boleh desimal                                                                   |
| MCP        | `1.25`  | Satuan jual produk, boleh desimal                                                                   |
| Storefront | `1250`  | Satuan kecilnya, bilangan bulat: gram untuk `kg`, mililiter untuk `liter`, sentimeter untuk `meter` |

`unit` menyebut satuan jualnya: `pcs`, `kg`, `liter`, atau `meter`. Untuk `pcs`, ketiganya sama.

## Uang

- Selalu rupiah bulat: `79000` berarti Rp 79.000. Tidak ada sen.
- Harga selalu per satuan jual, juga untuk barang per kg.
- `price` di Storefront adalah yang dibayar pembeli sekarang, setelah promosi. `price` di API toko adalah harga sebelum promosi.

## Waktu

- Waktu lengkap memakai ISO 8601 dalam UTC: `2026-12-20T08:15:30Z`.
- Tanggal saja, seperti `sale_date`, memakai jam outlet: WIB, WITA, atau WIT.

## Mengulang permintaan

Jawaban hilang di jalan? Kirim lagi isi yang sama persis dengan penanda yang sama. Yang dikerjakan hanya satu.

| API        | Untuk                                                | Penandanya                                         |
| ---------- | ---------------------------------------------------- | -------------------------------------------------- |
| API toko   | Stok, transfer, produksi, pengeluaran, promosi, poin | Header `Idempotency-Key`                           |
| API toko   | Pesanan dan reservasi baru                           | `external_id`                                      |
| API toko   | Produk dan varian baru                               | `sku`                                              |
| Storefront | Membuat pesanan                                      | Header `Idempotency-Key` di `/checkout/otp/verify` |
| MCP        | Stok dan uang                                        | `ref_id`                                           |

Di API toko, `201` berarti baru dibuat dan `200` berarti sudah ada: jawabannya hasil yang pertama, dan `X-Changed` bernilai `false`.

Produk yang diulang dijawab `409 sku_taken`, dan `details.product_id` adalah produk yang sudah dibuat.

Ulangi hanya untuk `429`, `5xx`, koneksi yang putus, dan `409` yang membawa `Retry-After`. Ada `Retry-After`? Tunggu selama itu. Tidak ada? Tunggu 2, 4, 8, 16, lalu 32 detik.

## Kesalahan

Bentuknya sama di API toko dan Storefront:

```json
{"error": {"code": "not_found", "message": "Produk tidak ditemukan.", "details": {}}}
```

Program memeriksa status dan `code`. `message` untuk dibaca orang dan bisa berubah.

### Soal paket

| Kode                | Di         | Artinya                                                     |
| ------------------- | ---------- | ----------------------------------------------------------- |
| `403 plan_required` | API toko   | Paket toko belum termasuk API. Mulai Mula.                  |
| `409 plan_limit`    | API toko   | Kapasitas paket penuh, misalnya jumlah produk.              |
| `plan_limit`        | MCP        | Sama: kapasitas paket penuh.                                |
| `no_api_access`     | MCP        | Toko itu tidak bisa dibuka lewat asisten AI.                |
| `403 plan_limit`    | Storefront | Akses API toko itu dibatasi. Pemilik toko menghubungi kami. |

## Kunci

| Kunci     | Untuk      | Dibuat di                     | Pemilik mengganti kata sandi                            |
| --------- | ---------- | ----------------------------- | ------------------------------------------------------- |
| `sak_`    | API toko   | **Pengaturan › Domain & API** | Tetap jalan, supaya sinkronisasi malam hari tidak putus |
| `spk_`    | MCP        | **Akun › Asisten AI Anda**    | Berhenti, karena asisten bertindak sebagai orangnya     |
| Tidak ada | Storefront |                               |                                                         |

Simpan kunci di server, misalnya sebagai environment variable. Jangan di halaman web, aplikasi HP, Git, atau chat dengan AI.

## Versi

| API        | Cara memilih versi                     | Yang berubah                                            |
| ---------- | -------------------------------------- | ------------------------------------------------------- |
| API toko   | Di alamatnya: `/merchant/v1`           | Hanya bertambah ([Versi](/merchant/versi))              |
| Storefront | Header `X-API-Version`, berisi tanggal | Tiap tanggal tetap bentuknya ([Versi](/guide/versions)) |
| MCP        | Tidak ada                              | Alat bisa bertambah                                     |

Di ketiganya, abaikan field yang tidak Anda kenal, dan perlakukan nilai baru sebagai "lainnya".

## Istilah

| Di backoffice    | Di API       | Artinya                                                                       |
| ---------------- | ------------ | ----------------------------------------------------------------------------- |
| Toko             | `shop`       | Satu usaha. Bisa punya beberapa outlet.                                       |
| Outlet           | `outlet`     | Satu lokasi, dengan stok dan jamnya sendiri.                                  |
| Varian           | `variant`    | Ukuran atau warna, dengan harga dan stok sendiri.                             |
| Pilihan tambahan | `modifier`   | Topping atau tingkat gula. Tidak ada di Storefront. Di MCP bernama `choices`. |
| Kode             | `sku`        | Kode barang atau barcode.                                                     |
| Harga modal      | `cost`       | Biaya toko untuk satu barang.                                                 |
| Resi             | `awb`        | Nomor pengiriman dari kurir.                                                  |
| DP               | `deposit`    | Uang muka. Belum dihitung sebagai penjualan.                                  |
| Link bayar       | `pay_link`   | Tagihan yang dibayar pembeli lewat link.                                      |
| Ambil nanti      | `pickup`     | Dipesan dulu, diambil pembeli di toko.                                        |
| Aplikasi ojol    | `app`        | GoFood, GrabFood, dan aplikasi lain yang ditambahkan toko.                    |
| Shift kasir      | `cash_shift` | Satu laci dari dibuka sampai dihitung.                                        |
