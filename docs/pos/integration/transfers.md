---
title: Transfer antar-outlet
description: Kirim barang dari satu outlet ke outlet lain, terima yang datang, dan temukan yang kurang.
sidebar_position: 25
---

# Transfer antar-outlet

Perlu izin **Stok** untuk mengirim dan menerima. Membaca tidak perlu izin.

| `status`    | Barangnya                         | Berikutnya                                         |
| ----------- | --------------------------------- | -------------------------------------------------- |
| `draft`     | Belum bergerak                    | `POST /shops/{shop}/transfers/{id}/send`           |
| `sent`      | Keluar dari outlet asal, di jalan | `POST /shops/{shop}/transfers/{id}/receive`        |
| `received`  | Masuk ke outlet tujuan            | Selesai. Mengembalikan barang adalah transfer baru |
| `cancelled` | Kembali ke outlet asal            | Selesai                                            |

`POST /shops/{shop}/transfers/{id}/cancel` membatalkan `draft` dan memanggil pulang yang masih `sent`.

```python title="transfer.py"
import sys
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
def kirim(path, isi, **header):
    r = sesi.post(API + shop + path, json=isi, headers=header, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

outlet = [o for o in ambil(shop + '/outlets')['data'] if o['active']]
if len(outlet) < 2:
    print('Toko ini hanya punya satu outlet.')
    sys.exit()

t = kirim('/transfers', {'from_outlet_id': outlet[0]['id'], 'to_outlet_id': outlet[1]['id'], 'send': True,
                         'lines': [{'sku': 'KSG-R', 'qty': 6}]},
          **{'Idempotency-Key': 'SJ-0412'})               # nomor surat jalan Anda, bukan tanggal hari ini
print('Dikirim', t['id'], t['sent_at'])

t = kirim(f"/transfers/{t['id']}/receive", {'lines': [{'id': b['id'], 'qty': b['qty'] - 1} for b in t['lines']]})
for b in t['lines']:                                          # satu pecah di jalan
    print(b['name'], 'dikirim', b['qty'], 'diterima', b['qty_received'])
```

- `"send": true` di `POST /shops/{shop}/transfers` langsung mengirim. Tanpa itu, jadi `draft`. Isi draft tidak bisa diubah: batalkan, lalu buat lagi.
- Outlet asal tidak bisa mengirim lebih dari stoknya: `409 insufficient_stock` menyebut barisnya, dan tidak ada yang dikirim.
- Semuanya datang utuh? Terima dengan isi `{}`. Ada yang kurang? Sebutkan **semua** baris dengan jumlah yang datang. Yang kurang tidak masuk stok mana pun.
- **Transfer yang sama hanya terhitung sekali**, walau diterima di dua sistem. Yang kedua dijawab `X-Changed` `false`, atau `409 transfer_moved` kalau jumlahnya beda.

## Permintaan dari outlet lain

`requested` `true`: outlet tujuan yang meminta barangnya (**Minta dari outlet lain**), dan `qty_requested` di tiap baris adalah yang diminta. Selama masih `draft`, outlet pengirim belum setuju, dan `send` mengirim semua yang diminta. **Jangan mengirim setiap `draft` secara otomatis.** Di backoffice, pengirim bisa mengurangi jumlahnya: `qty` 0 berarti baris itu tidak dikirim.

## Jumlah yang dibetulkan

Sesudah `received`, bisnis bisa membetulkan `qty_received` di backoffice. Transfernya datang lagi lewat cursor, jadi ganti salinan Anda. Stoknya muncul sebagai pergerakan [`receipt_fix`](/pos/integration/edit-stock#pergerakan).

## Menyalin transfer

`GET /shops/{shop}/transfers` memakai [cursor](/pos/integration/sales), dan `GET /shops/{shop}/transfers/{id}` membaca satu. Di daftar [pergerakan stok](/pos/integration/edit-stock#pergerakan), `ref_id` menunjuk ID transfernya. Jangan menghitung barang yang sama dari kedua daftar.
