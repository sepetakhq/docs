---
title: Foto dan banyak produk
description: Memasang foto lewat asisten AI, menambah 20 produk sekaligus, dan mengubah banyak harga dengan pratinjau.
sidebar_position: 3
---

# Foto dan banyak produk

## Foto produk

Minta saja: "pasang foto untuk produk saya".

| Di mana                                     | Caranya                                                                                                                                             |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude di browser, ChatGPT                  | `open_photo_box` menampilkan kotak di chat. Pilih foto tiap produk, lalu ketuk **Simpan**.                                                          |
| Claude Code, Codex, dan yang punya terminal | `create_photo_upload` memberi alamat untuk mengunggah satu berkas dengan `PUT`, berlaku 15 menit. Lalu `add_product_photo` dengan `upload_key`-nya. |
| Aplikasi apa pun                            | `add_product_photo` dengan `photo_url`: link `https` publik langsung ke gambarnya. Link berbagi Google Drive atau Dropbox biasanya ditolak.         |
| Kotaknya tidak muncul                       | Buka halaman produk di backoffice. `open_photo_box` memberi linknya.                                                                                |

- JPEG, PNG, atau WebP, paling besar 10 MB.
- Foto pertama Anda menggantikan **foto contoh**. Setelah itu foto lama tetap ada, dan yang baru menjadi sampul lewat kotak atau `cover: true`.
- Jumlah foto per produk menurut paket. Kalau penuh, jawabannya `plan_limit`.
- Foto yang dilampirkan di chat bisa langsung dipakai di ChatGPT. Claude tidak meneruskannya, jadi pilih lewat kotak.

## Menambah banyak produk

`create_products` membuat 1 sampai 20 produk sekaligus, lengkap dengan varian, stok awal, harga modal, dan pilihan tambahan. Jawabannya per produk:

| Hasil        | Artinya                                               |
| ------------ | ----------------------------------------------------- |
| `created`    | Dibuat                                                |
| `exists`     | Namanya sudah ada, tidak diubah                       |
| `incomplete` | Masih draf tanpa variannya. Betulkan, lalu kirim lagi |
| `refused`    | Ditolak, dengan sebabnya                              |
| `not_tried`  | Belum dicoba                                          |

Mengirim daftar yang sama dua kali aman. Produk baru menjadi draf, kecuali `publish` bernilai `true`.

## Mengubah banyak harga

`change_prices` memilih produk dengan `category_key`, `product_ids`, atau `all`, ditambah `percent` atau `amount`. Bisa juga `prices`, daftar harga pastinya. Paling banyak 100 harga.

1. Panggilan pertama tidak mengubah apa pun. Isinya semua harga lama dan baru, dan kode `confirm`.
2. Panggilan kedua, dengan isi yang sama dan kode itu, mengubah semuanya atau tidak sama sekali.

Harga berubah di antara keduanya, atau perubahannya sudah dilakukan? Jawabannya `price_moved`, jadi kenaikan tidak pernah terjadi dua kali. Daftar `prices` yang memang sudah berlaku dijawab `already_applied`.
