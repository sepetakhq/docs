---
title: Poin pelanggan
description: Tampilkan poin di aplikasi Anda, dan beri atau kurangi poin dari luar Kasir.
sidebar_position: 41
---

# Poin pelanggan

Untuk aplikasi member atau program loyalti Anda sendiri. Perlu izin **Data pelanggan** untuk melihat, **Promo & poin** untuk mengubah, dan **Pesanan** untuk menambah pelanggan.

| Panggilan                                  | Gunanya                                          |
| ------------------------------------------ | ------------------------------------------------ |
| `GET /shops/{shop}/loyalty`                | Cara mendapat poin, nilainya, dan hadiahnya      |
| `GET /shops/{shop}/customers/{id}/points`  | Riwayat poin seorang pelanggan, 50 per halaman   |
| `POST /shops/{shop}/customers/{id}/points` | Memberi poin, atau mengurangi dengan angka minus |

```python title="poin.py"
import sys
from datetime import date
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
def kirim(path, isi, **header):
    r = sesi.post(API + shop + path, json=isi, headers=header, timeout=30)
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

aturan = ambil(shop + '/loyalty')
if not aturan['enabled']:
    print('Toko ini belum menyalakan poin.')
    sys.exit()

nadia = kirim('/customers', {'phone': '081234567890', 'name': 'Nadia'})         # sudah ada? itu yang dijawab
kirim(f"/customers/{nadia['id']}/points", {'points': 50, 'note': 'Bonus ulang tahun'},
      **{'Idempotency-Key': f"ultah-{date.today().year}-{nadia['id']}"})        # sekali setahun

riwayat = ambil(f"{shop}/customers/{nadia['id']}/points")
print('Poin sekarang', riwayat['points'])
for p in riwayat['data']:
    print(p['at'][:10], p['kind'], p['points'], p['order_number'] or p['note'] or '')
```

- Poin dari pesanan masuk sendiri, asal pesanannya membawa nomor HP. Jangan menambahkannya lagi.
- Panggilan yang salah dibatalkan dengan panggilan sebaliknya, dengan `Idempotency-Key` baru.
- Poin tidak bisa dikurangi melebihi yang dimiliki: `409 points_short`. Setelah pesanan batal, poin bisa minus dengan sendirinya.
- **Menukar poin hanya bisa di Kasir.** Tampilkan `rewards` dan `point_value` di aplikasi Anda, lalu arahkan pembeli ke toko.
- Pemilik toko mendapat email, paling banyak sekali sehari untuk tiap kunci, bahwa kunci ini mengubah promosi atau poin.
