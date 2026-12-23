---
title: Ubah stok
description: Tambah dan kurangi stok, atau kirim hasil hitungan, tanpa merusak penjualan yang sedang berjalan.
sidebar_position: 23
---

# Ubah stok

Perlu izin **Stok**. Ada dua cara, dan bedanya penting karena toko tetap berjualan saat Anda mengirim.

| Yang Anda tahu                    | Pakai                                  | Contoh           |
| --------------------------------- | -------------------------------------- | ---------------- |
| Berapa yang masuk atau keluar     | `POST /shops/{shop}/stock/adjustments` | Barang datang 24 |
| Berapa yang ada, setelah dihitung | `POST /shops/{shop}/stock/counts`      | Di rak ada 40    |

Pakai yang pertama kalau bisa. Selisih selalu benar, berapa pun yang terjual di saat yang sama.

Barangnya pindah ke outlet lain? Pakai [transfer](/pos/integration/transfers). Dibuat dari bahan? Pakai [produksi](/pos/integration/recipes).

Keduanya untuk satu outlet dan paling banyak 100 barang per panggilan. Semua baris tersimpan, atau tidak sama sekali.

## Barang masuk dan keluar

```sh title="stok-masuk.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/stock/adjustments" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -H "Idempotency-Key: PO-118" \
  -d "{
    \"outlet_id\": \"$SEPETAK_OUTLET\",
    \"reason\": \"receive\",
    \"note\": \"PO-118\",
    \"lines\": [{\"sku\": \"KSG-R\", \"delta\": 24}, {\"sku\": \"KSG-L\", \"delta\": 12}]
  }"
```

- `reason`: `receive` barang masuk, `waste` rusak atau hilang, `adjust` selain itu, misalnya terjual di sistem lain.
- Barangnya boleh disebut dengan `sku`, atau `product_id`, ditambah `variant_id` untuk varian.
- `delta` memakai satuan jual: `1.25` untuk 1,25 kg, `-2` untuk berkurang 2.
- `unit_cost` pada `receive` ikut mengubah harga modal barang. Perlu izin **Harga modal & resep**.

## Idempotency-Key

Wajib di kedua panggilan. Isinya nomor dokumen Anda, 1 sampai 100 karakter: `PO-118`, `hitung-2026-12-20`.

Jawaban hilang? Kirim lagi isi yang sama dengan nomor yang sama. Jawabannya `200` dengan hasil yang pertama, dan stok tidak bertambah dua kali.

**Simpan isi permintaan sebelum mengirim, lalu kirim ulang persis yang tersimpan.** Isi yang disusun ulang mudah berbeda, dan jawabannya `422 idempotency_key_reused`:

| Dianggap sama                  | Dianggap lain                                  |
| ------------------------------ | ---------------------------------------------- |
| Urutan field dan spasi berbeda | Urutan baris berbeda                           |
| `3` dan `3.0`                  | `sku` dengan huruf besar atau kecil yang lain  |
|                                | Field tambahan, juga yang berisi `null`        |
|                                | `movements_cursor` atau `counted_at` yang baru |

Perubahan lain memakai nomor lain. Nomor acak yang dibuat ulang tiap percobaan tidak melindungi apa pun.

## Hasil hitungan

`qty` adalah yang bebas dijual. Barang untuk pesanan online yang belum dikirim jangan ikut dihitung.

Sebutkan kapan angkanya benar, dengan salah satu dari dua cara:

- **`counted_at`** untuk orang yang menghitung rak: jam saat dihitung, paling lama 24 jam lalu. Yang terjual atau masuk setelah jam itu tetap diperhitungkan, jadi catat barang datang sebelum mulai menghitung. Jam tanpa pecahan detik berarti akhir detik itu.
- **`movements_cursor`** untuk sistem gudang yang punya angkanya sendiri dari daftar pergerakan: `next_cursor` terakhir yang sudah masuk ke angka Anda.

```sh title="hitung.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/stock/counts" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -H "Idempotency-Key: hitung-2026-12-20" \
  -d "{
    \"outlet_id\": \"$SEPETAK_OUTLET\",
    \"counted_at\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
    \"lines\": [{\"sku\": \"KSG-R\", \"qty\": 40}]
  }"
```

Baris dengan `applied` `false` dan `reason` `newer_count` dibiarkan, karena ada orang yang menghitungnya setelah Anda. Kasir yang sedang tanpa internet belum mengirim penjualannya, jadi sambungkan dulu sebelum menghitung.

## Habis hari ini

`POST /shops/{shop}/stock/sold-out` menandai sampai 100 produk habis di satu outlet, sama dengan **Habis hari ini** di Kasir. Angka stoknya tidak berubah.

```json
{"outlet_id": "…", "sold_out": true, "lines": [{"sku": "RTW"}]}
```

- Tandanya hilang sendiri tengah malam, jam outlet. `false` menjualnya lagi sekarang.
- Dikirim ulang lewat tengah malam, yang ditandai adalah hari yang baru.
- Hanya untuk produk utuh. Untuk satu varian, buat stoknya 0.

## Pergerakan

`GET /shops/{shop}/stock/movements` memuat setiap barang masuk dan keluar sekali, dengan [cursor yang sama caranya](/pos/integration/sales). Pergerakan tidak pernah berubah; pembatalan adalah pergerakan baru.

Yang Anda tulis sendiri datang lagi di sini dengan `ref_type` `api` dan `ref_id` sama dengan `id` di jawaban tulisan Anda. Lewati supaya tidak dihitung dua kali.

Jumlah yang datang bisa dibetulkan bisnis sesudah diterima, di transfer atau di [pesan barang](/pos/integration/purchases). Pembetulannya adalah pergerakan baru dengan `ref_type` `receipt_fix`:

| `reason`      | `ref_id` menunjuk |
| ------------- | ----------------- |
| `transfer_in` | ID transfernya    |
| `receive`     | ID pesan barang   |

`delta`-nya bisa di bawah 0, walau `reason`-nya `receive` atau `transfer_in`. Jangan menganggap keduanya selalu barang masuk.

### Saldo awal

Pembacaan pertama hanya sejauh riwayat paket toko, jadi menjumlah `delta` saja bisa kurang. Saldo awal tiap barang di tiap outlet:

- Ada pergerakannya: `balance_after` − `delta` dari pergerakan pertama yang Anda terima.
- Tidak ada pergerakannya: `available` di [daftar stok](/pos/integration/products). Angkanya tidak berubah selama itu.

### Menyamakan tiap malam

Isi permintaan disimpan dulu, jadi program yang mati di tengah jalan mengirim hal yang sama saat dijalankan lagi.

```python title="gudang.py"
import sys, time
from datetime import date
from sinkron import API, ambil, db, json, requests, salin, sesi, toko

shop = f'/shops/{toko[0]}'
gerak = shop + '/stock/movements'
kunci = f'gudang-{date.today()}'
db.execute('CREATE TABLE IF NOT EXISTS kiriman (kunci TEXT PRIMARY KEY, isi TEXT)')

def susun():
    salin(gerak)                               # sampai has_more false
    cursor = db.execute('SELECT cursor FROM posisi WHERE daftar = ?', (gerak,)).fetchone()[0]
    outlet = next(o['id'] for o in ambil(shop + '/outlets')['data'] if o['active'])
    isi = json.dumps({'outlet_id': outlet, 'movements_cursor': cursor,
                      'lines': [{'sku': 'KSG-R', 'qty': 38}]})   # angka dari gudang Anda
    with db:
        db.execute('INSERT INTO kiriman VALUES (?, ?)', (kunci, isi))
    return isi

for _ in range(10):
    simpan = db.execute('SELECT isi FROM kiriman WHERE kunci = ?', (kunci,)).fetchone()
    try:
        r = sesi.post(API + shop + '/stock/counts', timeout=30, headers={'Idempotency-Key': kunci},
                      data=simpan[0] if simpan else susun())
    except requests.RequestException:          # jawaban hilang: kirim lagi yang tersimpan
        time.sleep(5)
        continue
    if r.status_code in (200, 201):
        print(r.status_code, r.json()['lines'])
        sys.exit()
    if r.status_code < 500 and r.status_code != 429:
        if r.json()['error']['code'] != 'cursor_not_ready':
            break
        with db:                               # belum ada yang tersimpan di Sepetak: susun lagi
            db.execute('DELETE FROM kiriman WHERE kunci = ?', (kunci,))
    time.sleep(5)
sys.exit(r.text)
```
