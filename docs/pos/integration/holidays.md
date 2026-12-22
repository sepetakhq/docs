---
title: Libur dan pengumuman
description: Tutup toko atau satu outlet untuk libur, dan ganti pengumuman di toko online, dari kalender Anda.
sidebar_position: 44
---

# Libur dan pengumuman

Perlu izin **Libur & pengumuman**.

| Panggilan                                   | Yang terjadi                                        |
| ------------------------------------------- | --------------------------------------------------- |
| `PUT /shops/{shop}/holiday`                 | Seluruh toko libur, sekarang atau mulai `starts_on` |
| `DELETE /shops/{shop}/holiday`              | Buka lagi, atau membatalkan libur yang akan datang  |
| `PUT /shops/{shop}/outlets/{id}/holiday`    | Satu outlet libur. Toko online tetap buka           |
| `DELETE /shops/{shop}/outlets/{id}/holiday` | Outlet itu buka lagi                                |
| `PUT /shops/{shop}/announcement`            | Mengganti baris di atas toko online                 |

```python title="libur.py"
import sys
from datetime import date, timedelta
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

mulai = date.today() + timedelta(days=30)
buka = mulai + timedelta(days=3)
if len(sys.argv) > 2:                                         # python3 libur.py 2027-03-09 2027-03-15
    mulai, buka = map(date.fromisoformat, sys.argv[1:3])

shop = f'/shops/{toko[0]}'
def kirim(path, isi):
    r = sesi.put(API + shop + path, json=isi, timeout=30)
    if r.status_code != 200:
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

libur = kirim('/holiday', {'starts_on': str(mulai), 'reopens_on': str(buka)})
kirim('/announcement', {'enabled': True, 'text': f'Libur {mulai:%d/%m} sampai {buka - timedelta(days=1):%d/%m}'})
print('Tutup sekarang:', libur['closed'], ambil(shop)['holiday'])
```

- `reopens_on` adalah hari **buka lagi**, bukan hari libur terakhir. Tutup hari ini saja? Isi dengan besok.
- `"reopens_on": null` berarti tutup sampai ada yang membukanya.
- Libur menghentikan pesanan online baru dan [pesanan lewat API](/pos/integration/create-order), kecuali yang [sudah dibayar di luar](/pos/integration/outside-orders). **Kasir tetap bisa berjualan.** Pesanan lama tetap bisa dibayar, dan pembeli tidak kami kabari.
- Toko dan outlet punya libur masing-masing. Outlet yang liburnya sendiri belum selesai tetap tutup setelah toko dibuka.
- Libur seluruh toko bisa dikirim 120 kali per jam, termasuk membukanya. Kirim saat kalendernya berubah, tidak tiap menit.
- Pengumuman paling panjang 120 karakter.

## Pengaturan toko

`GET /shops/{shop}` menyebut fitur yang menyala, pajak, metode pembayaran, kurir, dan aplikasi ojol. `GET /shops/{shop}/outlets` menyebut hal yang sama per outlet, ditambah `opening_hours` untuk dibaca orang: pesanan di luar jam itu tetap diterima. Selain libur dan pengumuman, pengaturan hanya bisa diubah di backoffice.
