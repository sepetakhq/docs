---
title: Produk dan stok
description: Cocokkan barang Anda dengan produk Sepetak lewat SKU, simpan ID kami, lalu ikuti perubahan harga dan stok tiap outlet.
sidebar_position: 20
---

# Produk dan stok

Produk dan stok ada di dua daftar. Keduanya memakai [cursor yang sama caranya dengan pesanan](/pos/integration/sales), dan `sinkron.py` di halaman itu sudah menyalinnya.

| Daftar                         | Datang lagi saat                                         | Isi                                             |
| ------------------------------ | -------------------------------------------------------- | ----------------------------------------------- |
| `GET /shops/{shop}/products`   | Nama, harga, foto, varian, atau pilihan tambahan berubah | Satu baris per produk                           |
| `GET /shops/{shop}/stock`      | Ada penjualan, barang masuk, atau koreksi                | Satu baris per produk, semua outlet di dalamnya |
| `GET /shops/{shop}/categories` | Tidak memakai cursor; ambil semuanya                     | `key` dan nama kategori                         |
| `GET /shops/{shop}/outlets`    | Tidak memakai cursor; ambil semuanya                     | Outlet, termasuk yang sudah dimatikan           |

## Mencocokkan barang

1. Salin semua produk.
2. Cocokkan `sku` Sepetak dengan kode barang Anda. Produk dengan varian memakai `variants[].sku`; `sku` produknya boleh diabaikan.
3. Simpan pasangan kode Anda dan ID Sepetak: `id` produk, ditambah `variants[].id` kalau ada varian.
4. Setelah itu pakai ID, bukan SKU. SKU bisa diganti atau dikosongkan.

Banyak toko belum mengisi SKU. Untuk yang kosong, cocokkan nama dan minta orang toko memeriksanya sekali.

Kodenya lalu bisa Anda isi lewat API, [juga untuk varian](/pos/integration/edit-products#ubah-produk).

## Membaca produk

Satu produk saja? `GET /shops/{shop}/products/{id}`. Fotonya: `GET /shops/{shop}/products/{id}/images`.

- `variants` kosong berarti produknya sendiri yang dijual. Kalau ada isinya, hanya varian yang dijual, dan `price` produk adalah harga varian termurah.
- `price` adalah harga sebelum promosi.
- `cost` perlu izin **Harga modal & resep**.
- Daftar ini memuat semuanya: `status` `draft` belum dijual, `ingredient` adalah bahan baku, dan `archived_at` yang terisi berarti sudah diarsipkan.
- Pilihan tambahan seperti topping ada di `modifier_groups`, dan [resep](/pos/integration/recipes) di `recipe`.
- `sell_on`, `not_sold_at`, `on_sale_from`, dan `on_sale_until` menyebut [di mana dan kapan produk dijual](/pos/integration/variants#di-mana-dan-kapan-dijual).

## Membaca stok

- `levels` berisi satu baris per outlet, atau per outlet dan varian. Ganti seluruhnya tiap kali produknya datang.
- Outlet yang tidak tercantum belum pernah menyimpan produk itu. Anggap 0.
- `available` adalah yang masih bisa dijual. Pesanan online yang belum dikirim sudah dikurangkan, jadi barang di rak bisa lebih banyak.
- `available` bisa minus kalau Kasir menjual melebihi hitungan, dan `null` kalau stoknya tidak dihitung. `stock_mode` menyebutnya: `counted` dan `daily` (dibuat ulang tiap hari) dihitung; `unlimited`, `preorder`, dan `recipe` tidak.
- `sold_out_until` yang belum lewat berarti outlet menandai barang habis, berapa pun `available`.

Program ini membaca hasil `sinkron.py` dan menulis stok per SKU ke `stok.csv`:

```python title="stok.py"
import csv, json, sqlite3

db = sqlite3.connect('toko.db')
def salinan(nama):
    for (isi,) in db.execute('SELECT isi FROM salinan WHERE daftar LIKE ?', ('%/' + nama,)):
        yield json.loads(isi)

produk = {p['id']: p for p in salinan('products')}
with open('stok.csv', 'w', newline='') as f:
    tulis = csv.writer(f)
    tulis.writerow(['sku', 'nama', 'outlet_id', 'tersedia', 'satuan'])
    for s in salinan('stock'):
        p = produk.get(s['id'])
        if not p or p['archived_at']:
            continue
        for baris in s['levels']:
            if baris['available'] is not None:
                tulis.writerow([baris['sku'], p['name'], baris['outlet_id'], baris['available'], s['unit']])
print(sum(1 for _ in open('stok.csv')) - 1, 'baris di stok.csv')
```
