---
title: Pesanan dari GoFood atau website sendiri
description: Catat pesanan yang uangnya sudah Anda terima di luar Sepetak, supaya masuk dapur, stok, dan laporan. Dari GoFood, marketplace, atau website sendiri.
sidebar_position: 31
---

# Pesanan dari GoFood atau website sendiri

Pembeli sudah membayar di tempat lain. Sistem Anda menerima pesanannya, lalu mencatatnya di Sepetak dengan `POST /shops/{shop}/orders` dan `pay_by` `paid`. Perlu izin **Pesanan** dan **Pembayaran dari luar**.

| Ikut                                             | Tidak ikut                  |
| ------------------------------------------------ | --------------------------- |
| Laporan penjualan, Laba-rugi, dan pajak          | Laci kas dan shift Kasir    |
| Stok, juga bahan resepnya                        | Saldo, jadi tidak ditarik   |
| Layar Pesanan, kalau barangnya belum diserahkan  | Promosi dan voucher toko    |
| Poin pelanggan, kalau ada HP dan bukan lewat app | Email konfirmasi ke pembeli |

## Lewat aplikasi atau langsung ke rekening

Isi salah satu di `payment`, jangan keduanya:

| Uangnya                                                       | Tulis                                                                                        |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Ditampung aplikasi: GoFood, GrabFood, ShopeeFood, marketplace | `app`. Potongan aplikasi di `fee`; tanpa itu, dihitung dari komisi yang diatur pemilik toko. |
| Masuk rekening toko sendiri                                   | `method`: `TRANSFER`, `QRIS_STATIC`, `EDC_DEBIT`, atau `EDC_CREDIT`                          |

ID aplikasinya ada di `apps` pada `GET /shops/{shop}`. `on` `false` tetap bisa dipakai: itu hanya tombolnya di Kasir. Tokopedia atau "Website" belum ada di sana? Pemilik toko menambahkannya di **Pengaturan › Pembayaran**. ID yang salah dijawab `400 unknown_app`, dengan daftar yang benar.

Uang tunai tidak bisa dicatat di sini. Tunai diterima di Kasir.

## Program

Program ini mengirim satu pesanan. Barangnya cukup disebut dengan SKU-nya di Sepetak. Dijalankan dua kali, pesanannya tetap satu.

```python title="gofood.py"
import sys, time
from sinkron import API, requests, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

GOFOOD = {'nomor': 'F-7781', 'potongan': 9600,        # dari sistem Anda
          'barang': [{'sku': 'KSG-R', 'jumlah': 2, 'harga': 24000}]}

shop = f'/shops/{toko[0]}'

pesanan = {
    'external_id': 'gofood-' + GOFOOD['nomor'],
    'pay_by': 'paid',
    'payment': {'app': 'gofood', 'fee': GOFOOD['potongan']},
    'customer': {'name': GOFOOD['nomor']},      # yang dipanggil dapur, bukan nama pembeli
    'lines': [{'sku': b['sku'], 'qty': b['jumlah'], 'unit_price': b['harga']} for b in GOFOOD['barang']],
    'expected_total': sum(b['jumlah'] * b['harga'] for b in GOFOOD['barang']),
}
for tunggu in (2, 4, 8, 16, 0):
    try:
        r = sesi.post(API + shop + '/orders', json=pesanan, timeout=30)
    except requests.RequestException as e:                   # jawaban hilang: kirim lagi, isinya sama
        masalah, jeda = str(e), tunggu
    else:
        if r.status_code in (200, 201):
            print(r.json()['number'], r.json()['total'], 'baru:', r.headers['X-Changed'])
            sys.exit()
        masalah, jeda = f'{r.status_code} {r.text}', int(r.headers.get('Retry-After', tunggu))
        if r.status_code != 429 and r.status_code < 500:
            break                                            # perbaiki dulu, lalu nomornya boleh dipakai lagi
    if tunggu:
        time.sleep(jeda)
sys.exit(masalah)
```

## Dari website sendiri

Uangnya masuk rekening toko dan barangnya diambil pembeli, jadi nama dan HP wajib:

```json
{
  "external_id": "web-20931",
  "pay_by": "paid",
  "payment": {"method": "TRANSFER", "paid_at": "2026-12-21T05:00:00Z"},
  "customer": {"name": "Rina", "phone": "081234567891"},
  "lines": [{"sku": "KUE-01", "qty": 1, "unit_price": 120000}],
  "discount_total": 10000,
  "expected_total": 110000
}
```

Sudah dikirim atau diserahkan? Tambahkan `"collected": true`. Pesanannya tercatat sebagai penjualan, tanpa masuk Layar Pesanan. Kurir tidak bisa dipesan lewat API, jadi pengirimannya Anda atur sendiri.

## Harga dan pajak

- `unit_price` adalah harga satu barang di tempat Anda, topping sudah termasuk. Harga toko tidak dipakai.
- `expected_total` adalah jumlah semua baris dikurangi `discount_total`. Beda satu rupiah pun dijawab `409 price_changed`, dan `details.total` menyebut hitungan kami.
- `discount_total` hanya potongan yang ditanggung toko. Potongan yang dibayari aplikasi jangan dikurangkan, karena toko tetap menerima uangnya.
- **Pajak toko dianggap sudah ada di dalam harga Anda.** Harganya belum termasuk pajak? Kirim `"prices_include_tax": false`: pajak dan biaya layanan toko ditambahkan, dan `expected_total` harus memuatnya.
- Totalnya lima kali harga toko atau lebih? `409 confirm_needed`. Biasanya satu nol terlalu banyak. Minta orang memeriksanya sebelum mengirim `"confirm": true`.

## Yang perlu diketahui

- **Toko punya beberapa outlet? Isi `outlet_id`**, karena itu menentukan stok dan dapur yang dipakai. Tanpa itu, dipakai outlet yang menjual online, atau outlet pertama.
- Barang disebut dengan `sku` atau `product_id`, salah satu. Produk yang sudah diarsipkan hanya ketemu lewat ID-nya. SKU yang tidak dikenal menolak seluruh pesanan, dan `details.lines` menyebut barisnya.
- **Stok boleh minus.** Pembeli sudah membayar, jadi pesanan tetap masuk walau stok kurang, produknya disembunyikan atau diarsipkan, atau toko sedang libur.
- `payment.paid_at` menentukan hari di Laporan, paling lama 8 hari lalu. `synced_at` menyebut kapan pesanannya sampai.
- **Pesanan dengan `app`: isi `customer.name` dengan nomor pesanan aplikasinya, jangan nama asli pembeli.** Pesanan ini tidak terhubung ke data pelanggan. Kalau pembelinya nanti minta datanya dihapus, namanya di sini tidak akan ditemukan. Nomor HP juga tidak disimpan.
- Harga Anda di atas harga toko? Poin pelanggan dihitung dari harga toko.
- `409 kitchen_unreachable`: outlet memakai Komputer kasir, yang belum bisa menampilkan pesanan ini di dapur. Beri tahu dapur dengan cara lain, lalu kirim dengan `"collected": true`.

## Batal

`POST /shops/{shop}/orders/{id}/cancel` mengeluarkan penjualannya dari Laporan dan menarik poinnya. Mengembalikan uangnya tugas Anda.

```json
{"reason": "Pembeli batal", "restock": false}
```

- `restock` `false` berarti barangnya tidak kembali ke stok, misalnya makanan yang sudah dibuat. Tanpa itu, stok kembali.
- Hanya sampai akhir bulan pembayarannya, menurut jam outlet. Setelah itu dijawab `409 month_closed`, karena pajaknya mungkin sudah dilaporkan. Catat pengembaliannya di sistem Anda.
- Pembatalannya tercatat di `GET /shops/{shop}/reports/corrections` sebagai `sale_void`, dengan nama kunci Anda dan alasannya.
- Satu barang saja tidak bisa dikembalikan. Batalkan pesanannya, lalu kirim sisanya dengan `external_id` baru.

Dapur sudah selesai? Tandai [siap dan diambil](/pos/integration/edit-order#siap-dan-diambil).
