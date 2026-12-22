---
title: Ubah pesanan
description: Tandai pesanan online dikirim dengan nomor resi, selesaikan, atau batalkan yang belum dibayar.
sidebar_position: 23
---

# Ubah pesanan

Perlu izin **Pesanan**. Ketiganya menjawab pesanan seperti keadaannya sekarang.

```sh title="kirim.sh"
curl -s "https://api.sepetak.com/api/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_ORDER/ship" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"awb": "JNE0012345678"}'
```

```sh title="selesai.sh"
curl -s -X POST "https://api.sepetak.com/api/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_ORDER/complete" \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

```sh title="batal.sh"
curl -s "https://api.sepetak.com/api/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_UNPAID/cancel" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"reason": "Pembeli batal"}'
```

| Panggilan  | Untuk pesanan                                                         | Yang terjadi                                                                                        |
| ---------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `ship`     | Toko online, sudah dibayar (`processing`). Juga untuk mengoreksi resi | Menjadi `shipped`, pembeli mendapat email. Tidak memesan kurir. `fulfilment` `pickup`: tanpa `awb`. |
| `complete` | `shipped`                                                             | Menjadi `completed`. Tidak wajib: selesai sendiri setelah 14 hari.                                  |
| `cancel`   | Belum dibayar sama sekali                                             | Menjadi `cancelled`, stok kembali. Tidak bisa diurungkan.                                           |

Tidak menyimpan ID pesanan buatan Anda? Kirim lagi permintaan pembuatannya, isinya sama: jawabannya pesanan itu, lengkap dengan `id`.

## Mengulang dan mengoreksi

Mengirim panggilan yang sama dua kali aman. Header `X-Changed` berisi `true` kalau panggilan itu yang mengubahnya, `false` kalau keadaannya sudah begitu.

Resi terdiri dari 4 sampai 40 huruf, angka, dan tanda hubung, dengan paling banyak satu spasi. Kata yang lebih dari 4 huruf harus memuat angka: `JNE0012345678`, atau `KURIR1` untuk kurir sendiri. Yang lain dijawab `400 invalid_awb`, dengan `message` yang bisa ditampilkan ke orang toko.

Resi salah? Panggil `ship` lagi dengan resi yang benar. Bisa juga setelah pesanan `completed`. Selama masih `shipped`, pembeli mendapat email untuk tiga koreksi pertama; selain itu disimpan tanpa email. Beda huruf besar dan kecil tidak dihitung koreksi.

Saat membatalkan, QR atau virtual account yang sedang dibuka pembeli ditarik dulu. Ternyata sudah dibayar? Pesanannya tetap jalan dan jawabannya `409 order_paid`.

`409 order_changed` berarti orang lain mengubah pesanan di saat yang sama. Baca lagi, lalu putuskan lagi.

## Yang tetap di backoffice

- Membatalkan pesanan yang sudah dibayar, sudah ada DP, atau pembelinya bilang sudah transfer. Uangnya perlu dilihat orang.
- Menandai pesanan sudah dibayar.
- Membatalkan penjualan Kasir dan pesanan meja.
- Saldo, penarikan, staf, perangkat, dan pengaturan toko.
