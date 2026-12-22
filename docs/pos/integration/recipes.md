---
title: Resep dan produksi
description: Kirim resep dari sistem dapur, catat yang dibuat hari ini, dan baca pemakaian bahan.
sidebar_position: 24
---

# Resep dan produksi

Untuk dapur pusat atau pabrik roti. Toko harus menyalakan Resep & bahan baku.

Ada dua macam produk dengan resep, dibedakan oleh `at_sale`:

| `at_sale` | Contoh            | Bahan berkurang saat                | Stok produknya                        |
| --------- | ----------------- | ----------------------------------- | ------------------------------------- |
| `false`   | Roti, saus jadi   | Dibuat, lewat [produksi](#produksi) | Dihitung                              |
| `true`    | Kopi, nasi goreng | Terjual                             | Tidak ada; `stock_mode` jadi `recipe` |

## Resep

`PUT /shops/{shop}/products/{id}/recipe` mengganti seluruh resep. Perlu izin **Harga & produk** dan **Harga modal & resep**. Bahannya adalah produk juga, dengan `status` `ingredient`.

Program ini membuat bahan dan produknya kalau belum ada, mengirim resepnya, lalu mencatat produksi hari ini:

```python title="produksi.py"
import sys
from datetime import date
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
def kirim(cara, path, isi, **header):
    r = sesi.request(cara, API + shop + path, json=isi, headers=header, timeout=30)
    if r.status_code == 409 and r.json()['error']['code'] == 'sku_taken':
        return {'id': r.json()['error']['details']['product_id']}         # sudah dibuat sebelumnya
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

kirim('POST', '/products', {'name': 'Tepung protein tinggi', 'sku': 'TPG', 'price': 0, 'cost': 14000,
                            'unit': 'kg', 'status': 'ingredient'})
roti = kirim('POST', '/products', {'name': 'Roti Tawar', 'sku': 'RTW', 'price': 18000, 'status': 'published'})

kirim('PUT', f"/products/{roti['id']}/recipe", {
    'yield': 10, 'at_sale': False,                            # 10 roti dari 3,5 kg tepung
    'lines': [{'sku': 'TPG', 'qty': 3.5}]})

outlet = next(o['id'] for o in ambil(shop + '/outlets')['data'] if o['active'])
hasil = kirim('POST', '/stock/productions', {'outlet_id': outlet, 'note': 'Batch pagi', 'lines': [{'sku': 'RTW', 'qty': 20}]},
              **{'Idempotency-Key': f'dapur-{date.today()}-pagi'})
print('Dibuat', [(b['qty'], b['available']) for b in hasil['made']])
print('Dipakai', [(b['name'], b['qty'], b['unit'], b['available']) for b in hasil['used']])
```

- Jumlah bahan memakai satuan bahannya: `0.018` untuk 18 gram dari bahan per kg.
- `for_variant_id` membuat satu baris berlaku hanya untuk varian itu, `for_option_id` hanya untuk satu topping.
- Penjualan yang sudah terjadi tetap memakai modal lama.
- Mengubah ke `at_sale` `true` ditolak selama produknya masih punya stok: `409 stock_held`.

## Produksi

`POST /shops/{shop}/stock/productions` menambah stok barang jadi dan mengurangi bahannya. Perlu izin **Stok**.

- **Bahan boleh minus.** Yang sudah dipakai memang sudah dipakai.
- Harga modal barang jadi mengikuti resep, kalau modal semua bahannya terisi.
- Produk dengan stok harian dicatat toko di daftar pagi, bukan di sini. Barisnya dijawab `daily_stock`.

Salah catat? `POST /shops/{shop}/stock/productions/{id}/cancel`, hanya di hari yang sama dan selama hasilnya masih utuh. Selain itu, betulkan dengan [hitungan stok](/pos/integration/edit-stock#hasil-hitungan). Harga modalnya tidak ikut kembali.

## Pemakaian bahan

`GET /shops/{shop}/reports/usage` menyebut tiap bahan: stok awal, masuk, dipakai, terbuang, selisih hitungan, dan sisanya. Caranya sama dengan [laporan lain](/pos/integration/reports).
