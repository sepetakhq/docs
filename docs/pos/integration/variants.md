---
title: Varian, topping, dan kategori
description: Tambah dan hapus varian, atur topping dan pilihan lain, dan rapikan kategori produk.
sidebar_position: 22
---

# Varian, topping, dan kategori

Perlu izin **Harga & produk**. Contohnya melanjutkan produk di [Ubah harga dan produk](/pos/integration/edit-products).

## Tambah varian

`POST /shops/{shop}/products/{id}/variants` menambah satu varian. Yang lain tidak berubah.

```sh title="varian-baru.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products/$SEPETAK_PRODUCT/variants" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"options": {"Ukuran": "XL"}, "sku": "KSG-XL", "price": 28000}'
```

- Isi `options` dengan satu nilai untuk setiap pilihan produknya. Nilai yang belum ada, seperti `XL`, dibuat.
- Stoknya mulai dari 0. Isi lewat [Ubah stok](/pos/integration/edit-stock).
- Hanya untuk produk yang sudah punya varian. Produk tanpa varian dijawab `409 no_variants`: buat produk baru dengan varian, atau tambah yang pertama di backoffice.
- Mengirim ulang isi yang sama aman.

## Hapus varian

`DELETE /shops/{shop}/products/{id}/variants/{variant}` menghapusnya untuk selamanya. Pesanan yang selesai dan laporan tetap menyebut namanya.

Ditolak selama varian itu masih punya stok (juga stok minus), dipakai pesanan terbuka, transfer, atau resep, atau tinggal satu-satunya. Kodenya menyebut yang mana ([Kesalahan](/pos/integration/errors#varian-kategori-dan-resep)). Hanya ingin berhenti menjualnya di satu outlet? Buat stoknya 0.

## Topping dan pilihan lain

Semuanya ada di `modifier_groups` pada produk, dan dikirim **utuh** lewat `PATCH /shops/{shop}/products/{id}`. Yang tidak ikut dikirim akan hilang.

```python title="topping.py"
import sys
from sinkron import API, db, json, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
semua = [json.loads(i) for (i,) in db.execute('SELECT isi FROM salinan WHERE daftar = ?', (shop + '/products',))]
kopi = next(p for p in semua if any(v['sku'] == 'KSG-R' for v in p['variants']))

grup = [{'id': g['id'], 'name': g['name'], 'required': g['required'], 'max': g['max'],
         'options': [{'id': o['id'], 'name': o['name'], 'price': o['price']} for o in g['options']]}
        for g in kopi['modifier_groups']]                     # yang sudah ada, dengan id-nya
if not any(g['name'] == 'Topping' for g in grup):
    grup.append({'name': 'Topping', 'max': 2, 'options': [
        {'name': 'Boba', 'price': 5000}, {'name': 'Keju', 'price': 6000}]})

r = sesi.patch(f"{API}{shop}/products/{kopi['id']}", json={'modifier_groups': grup}, timeout=30)
if r.status_code != 200:
    sys.exit(f'{r.status_code} {r.text}')
for g in r.json()['modifier_groups']:
    print(g['name'], [o['name'] for o in g['options']])
```

- **Kirim `id` grup dan pilihan yang dipertahankan.** Tanpa `id` ia dianggap baru, dan baris resepnya hilang.
- `required` `true` berarti pembeli wajib memilih. `max` adalah pilihan paling banyak, bawaannya 1.
- `price` ditambahkan ke harga produk.
- `sold_out` menandai satu pilihan habis. Hilangkan field itu kalau tidak berubah, supaya kiriman malam Anda tidak menyalakan lagi yang dimatikan kasir.

## Di mana dan kapan dijual

Field ini bisa dikirim saat membuat dan mengubah produk:

| Field                           | Gunanya                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `sell_on`                       | `all`, `online` hanya di toko online, atau `in_store` hanya di Kasir dan meja |
| `not_sold_at`                   | Daftar utuh ID outlet yang tidak menjualnya di Kasir dan meja                 |
| `on_sale_from`, `on_sale_until` | Mulai dan berhenti dijual                                                     |

Produk tidak datang lagi di daftar saat waktunya tiba, karena yang mengubahnya hanya jam. Bandingkan sendiri.

## Kategori

| Panggilan                               | Yang terjadi                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------ |
| `POST /shops/{shop}/categories`         | Dibuat, paling belakang. Nama yang sudah ada menjawab kategori yang lama       |
| `PATCH /shops/{shop}/categories/{key}`  | Berganti nama. `key` tetap, jadi produknya ikut                                |
| `DELETE /shops/{shop}/categories/{key}` | Dihapus. Produknya tetap ada, tanpa kategori, dan datang lagi di daftar produk |

Kategori yang dipakai sebuah promosi tidak bisa dihapus: `409 category_in_use` menyebut promosinya.
