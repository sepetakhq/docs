---
title: Ubah pesanan
description: Tandai pesanan dikirim, lunas, siap, atau diambil, ganti jam ambilnya, dan batalkan.
sidebar_position: 33
---

# Ubah pesanan

Perlu izin **Pesanan**. Semua panggilan di halaman ini menjawab pesanan seperti keadaannya sekarang, sama dengan `GET /shops/{shop}/orders/{id}`.

```sh title="kirim.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_ORDER/ship" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"awb": "JNE0012345678"}'
```

```sh title="selesai.sh"
curl -s -X POST "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_ORDER/complete" \
  -H "Authorization: Bearer $SEPETAK_KEY"
```

```sh title="batal.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/$SEPETAK_UNPAID/cancel" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"reason": "Pembeli batal"}'
```

| Panggilan                                 | Untuk pesanan                                                                                            | Yang terjadi                                                                                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `POST /shops/{shop}/orders/{id}/ship`     | Toko online, sudah dibayar (`processing`). Juga untuk mengoreksi resi                                    | Menjadi `shipped`, pembeli mendapat email. Tidak memesan kurir. `fulfilment` `pickup`: tanpa `awb`. |
| `POST /shops/{shop}/orders/{id}/complete` | `shipped`                                                                                                | Menjadi `completed`. Tidak wajib: selesai sendiri setelah 14 hari.                                  |
| `POST /shops/{shop}/orders/{id}/pay`      | Dibuat lewat API, belum dibayar                                                                          | Lunas                                                                                               |
| `POST /shops/{shop}/orders/{id}/ready`    | Ada di Layar Pesanan (`kitchen_status` tidak `null`)                                                     | Siap. Pembeli Ambil nanti mendapat satu email, kalau emailnya ada                                   |
| `POST /shops/{shop}/orders/{id}/collect`  | Ambil nanti atau app ojol, sudah dibayar. Bukan meja atau toko online                                    | Sudah diserahkan                                                                                    |
| `PATCH /shops/{shop}/orders/{id}`         | Ambil nanti, belum diambil                                                                               | Ganti `ready_by`, atau nama dan HP pengambilnya. Pembeli tidak dikabari                             |
| `POST /shops/{shop}/orders/{id}/cancel`   | Belum dibayar sama sekali, atau pembayarannya [dicatat lewat API](/pos/integration/outside-orders#batal) | Menjadi `cancelled`, stok kembali. Tidak bisa diurungkan.                                           |

Isi pesanan tidak bisa diubah. Batalkan, lalu buat yang baru.

Tidak menyimpan ID pesanan buatan Anda? Kirim lagi permintaan pembuatannya, isinya sama: jawabannya pesanan itu, lengkap dengan `id`.

## Siap dan diambil

Program ini mengikuti satu pesanan Ambil nanti sampai selesai: dibuat, dibayar lewat transfer, siap, lalu diserahkan. Jalankan tiap langkah saat kejadiannya, tidak sekaligus seperti di sini.

```python title="ambil-nanti.py"
import sys
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
def kirim(path, isi=None):
    r = sesi.post(API + shop + '/orders' + path, json=isi, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

kopi = next(p for p in ambil(shop + '/menu')['products'] if p['name'] == 'Kopi Susu Gula Aren')
p = kirim('', {'external_id': 'app-501', 'pay_by': 'at_pickup',
               'customer': {'name': 'Rina', 'phone': '081234567891'},
               'lines': [{'product_id': kopi['id'], 'variant_id': kopi['variants'][0]['id'], 'qty': 1}]})
print(p['number'], 'sisa', p['amount_due'])

p = kirim(f"/{p['id']}/pay", {'method': 'TRANSFER'})          # uangnya sudah Anda lihat di rekening toko
print('Lunas', p['paid_at'], p['kitchen_status'])
p = kirim(f"/{p['id']}/ready")
print('Siap', p['ready_at'])
p = kirim(f"/{p['id']}/collect")
print('Diambil', p['collected_at'])
```

Pesanan boleh diserahkan tanpa ditandai siap dulu. Yang belum dibayar ditolak, `409 pay_at_kasir`. Hanya toko yang bisa mengembalikannya ke langkah sebelumnya, di Layar Pesanan.

## Catat pembayaran

`pay` untuk uang yang sampai ke toko **di luar Sepetak**: `TRANSFER`, `QRIS_STATIC` (QRIS toko), `EDC_DEBIT`, atau `EDC_CREDIT`. Perlu izin **Pembayaran dari luar**.

- Tidak ada jumlah yang dikirim. Yang dicatat selalu seluruh sisanya, `amount_due`.
- Masuk Laporan, tidak masuk laci kas dan Saldo.
- Hanya pesanan yang dibuat lewat API. Pesanan dari Kasir dibayar di Kasir, dan transfer pesanan toko online dikonfirmasi [dengan cara lain](/pos/integration/bank-matching#transfer-pembeli).
- QR atau virtual account yang sedang dibuka pembeli ditarik dulu. Ternyata pembeli sudah membayar di sana? Jawabannya `409 order_paid`, dan uang yang Anda terima perlu dikembalikan.
- Pesanan meja yang seluruhnya sudah lunas membuat mejanya kosong lagi.

Salah catat? `cancel` membatalkan pesanan yang pembayarannya dicatat lewat API ([aturannya](/pos/integration/outside-orders#batal)).

## Mengulang dan mengoreksi

Mengirim panggilan yang sama dua kali aman, begitu juga `pay`, `ready`, dan `collect`. Header `X-Changed` berisi `true` kalau panggilan itu yang mengubahnya, `false` kalau keadaannya sudah begitu.

Resi terdiri dari 4 sampai 40 huruf, angka, dan tanda hubung, dengan paling banyak satu spasi. Kata yang lebih dari 4 huruf harus memuat angka: `JNE0012345678`, atau `KURIR1` untuk kurir sendiri. Yang lain dijawab `400 invalid_awb`, dengan `message` yang bisa ditampilkan ke orang toko.

Resi salah? Panggil `ship` lagi dengan resi yang benar. Bisa juga setelah pesanan `completed`. Selama masih `shipped`, pembeli mendapat email untuk tiga koreksi pertama; selain itu disimpan tanpa email. Beda huruf besar dan kecil tidak dihitung koreksi.

Saat membatalkan, QR atau virtual account yang sedang dibuka pembeli ditarik dulu. Ternyata sudah dibayar? Pesanannya tetap jalan dan jawabannya `409 order_paid`.

`409 order_changed` berarti orang lain mengubah pesanan di saat yang sama. Baca lagi, lalu putuskan lagi.

## Yang tetap di backoffice

- Membatalkan pesanan yang dibayar lewat Sepetak atau di Kasir, sudah ada DP, atau pembelinya bilang sudah transfer. Uangnya perlu dilihat orang.
- Membatalkan penjualan Kasir, dan pesanan meja yang belum dibayar (`409 void_required`). Pesanan meja yang pembayarannya dicatat lewat API bisa dibatalkan.

Daftar lengkapnya ada di [halaman pertama](/pos/integration#yang-tidak-bisa-lewat-api).
