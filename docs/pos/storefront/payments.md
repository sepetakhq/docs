---
title: Pembayaran
description: Yang ditampilkan untuk tiap cara bayar, biaya yang dibayar pembeli, dan yang dilakukan saat pembayaran gagal dibuka.
sidebar_position: 7
---

# Pembayaran

## Memilih cara bayar

Tampilkan `commerce.payment_methods` dari `GET /storefront/config`, dan kirim `code` pilihannya sebagai `payment_method` di draft.

- Tampilkan `name` apa adanya; nama rekening toko sudah lengkap, misalnya "Transfer SeaBank".
- `logo_url` ada untuk cara bayar yang kami kenal. Tidak ada? Tampilkan namanya.
- `min_order_total` dan `max_order_total` adalah batas untuk barang ditambah ongkir, setelah semua potongan. `0` berarti tidak dibatasi. Matikan pilihan yang di luar batas, dan sebutkan sebabnya.

### Biaya yang dibayar pembeli

Kalau toko membebankan biaya ke pembeli, `fee_flat` atau `fee_basis_pt` lebih dari 0. Tampilkan perkiraannya saat pembeli memilih, supaya totalnya tidak tiba-tiba naik:

```js
const perkiraan = (jumlah, m) => m.fee_flat + Math.ceil((jumlah * m.fee_basis_pt) / 10000);
```

`jumlah` adalah barang ditambah ongkir, setelah semua potongan. Angka pastinya `payment_fee` di draft, dan sudah termasuk di `total`.

## Menampilkan pembayaran

Jawaban verifikasi dan `GET /orders/track/{token}` membawa `payment`. **Lihat `payment.kind`, bukan `payment.method`**: cara bayar yang sama bisa datang dengan bentuk lain.

| `kind`            | Tampilkan                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `qr`              | `qr_payload` sebagai kode QR                                                                                  |
| `qr_image`        | Gambar di `qr_image_url`. Jangan jadikan alamatnya QR                                                         |
| `va`              | `va_bank` dan `va_number`                                                                                     |
| `redirect`        | Bawa pembeli ke `redirect_url`                                                                                |
| `manual_transfer` | `manual_bank`, `manual_account_number`, dan `manual_account_holder`                                           |
| `manual_qris`     | Gambar di `manual_qr_image_url`, dan minta pembeli mengetik `amount`                                          |
| `manual_whatsapp` | Link `wa.me` ke `manual_whatsapp_phone`, dengan pesan yang Anda susun sendiri. Nomornya sudah berbentuk `62…` |
| Yang lain         | Link ke halaman pesanan Anda                                                                                  |

**Tampilkan `payment.amount` persis sampai rupiah terakhir.** Untuk `manual_transfer` dan `manual_qris`, angka itu memuat `order.unique_code`, dan toko mengenali transfernya dari sana.

`expires_at` adalah batas waktu membayar, kalau ada.

## Pembayaran belum terbuka

Pesanan bisa ada tanpa `payment`, atau `kind`-nya kosong. Panggil `POST /orders/track/{token}/payment` tanpa isi untuk membukanya lagi. Kalau yang lama masih bisa dibayar, itu yang dikembalikan. Paling banyak lima kali per pesanan per jam.

## Transfer manual

Untuk `manual_*`, toko mencocokkan uangnya sendiri. Sediakan tombol "Saya sudah bayar" yang memanggil `POST /orders/track/{token}/payment/claim` tanpa isi. `buyer_claimed_at` terisi, dan batas waktunya diperpanjang sekali, 24 jam. Statusnya berubah setelah toko mengonfirmasi.

Penolakan dan yang harus dilakukan ada di [Kesalahan](/pos/storefront/errors#pembayaran).
