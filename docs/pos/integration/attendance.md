---
title: Absensi untuk software gaji
description: Ambil jam kerja, lembur, jadwal, dan komisi kru ke software gaji Anda, dan tahu kapan angkanya sudah final.
sidebar_position: 43
---

# Absensi untuk software gaji

Perlu izin **Data kru**. Hanya membaca: jam masuk, jadwal, dan persetujuan lembur tetap diurus di Sepetak. PIN, foto, dan gaji per orang tidak pernah ada di API.

| Panggilan                              | Isi                                                                          |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `GET /shops/{shop}/staff`              | Semua kru, juga yang sudah keluar. Cocokkan `id` dengan karyawan Anda sekali |
| `GET /shops/{shop}/attendance`         | Jam masuk dan pulang, terlambat, lembur, dan yang tidak datang               |
| `GET /shops/{shop}/schedule`           | Shift dan hari libur, juga hari yang akan datang                             |
| `GET /shops/{shop}/reports/commission` | Komisi tiap orang                                                            |

Absensi dan jadwal paling banyak 31 hari per panggilan. Komisi mengikuti [laporan lain](/pos/integration/reports), 366 hari.

```python title="absensi.py"
import csv, sys
from collections import defaultdict
from datetime import date, timedelta
from sinkron import ambil, toko  # berkas dari /pos/integration/sales, menyalin dulu

sampai = date.today()
dari = sampai - timedelta(days=30)
if len(sys.argv) > 2:                                         # python3 absensi.py 2026-11-26 2026-12-25
    dari, sampai = sys.argv[1:3]
shop = f'/shops/{toko[0]}'
nama = {k['id']: k['name'] for k in ambil(shop + '/staff')['data']}
absen = ambil(shop + '/attendance', **{'from': dari, 'to': sampai})

jumlah = defaultdict(lambda: {'hari': 0, 'menit': 0, 'lembur': 0, 'terlambat': 0, 'tidak_datang': 0})
periksa = belum_final = 0
for a in absen['records']:
    j = jumlah[a['staff_id']]
    if a['worked_minutes'] is None:                           # jam masuk atau pulang belum ada
        periksa += 1
    else:
        j['hari'] += 1
        j['menit'] += a['worked_minutes']
    if a['overtime']['status'] == 'approved':                 # yang lain belum disetujui toko
        j['lembur'] += a['overtime']['minutes']
    j['terlambat'] += a['late_minutes']
    belum_final += not a['final']
for a in absen['absences']:
    jumlah[a['staff_id']]['tidak_datang'] += 1

with open('absensi.csv', 'w', newline='') as f:
    tulis = csv.writer(f)
    tulis.writerow(['nama', 'hari', 'menit', 'lembur', 'terlambat', 'tidak_datang'])
    for id, j in jumlah.items():
        tulis.writerow([nama.get(id, id), *j.values()])
print(open('absensi.csv').read())
print(periksa, 'catatan tanpa jam lengkap,', belum_final, 'belum final')
```

- **Angkanya masih bisa berubah sampai `final` bernilai `true`.** Orang toko mengoreksi jam, jadwal diganti, atau perangkat yang tadinya offline mengirim belakangan. `final` menyala setelah toko membayar gaji hari itu di Sepetak. Tidak membayar lewat Sepetak? Sepakati tanggal tutup dengan toko, lalu ambil ulang pada tanggal itu.
- Ambil ulang seluruh periode dan ganti salinannya. Catatan yang dihapus toko hilang begitu saja, tanpa penanda.
- Jam pulang yang lupa berisi `null`. Kami tidak menebaknya, jadi minta toko membetulkannya.
- Shift malam dihitung di hari mulainya, lewat `work_day`.
- `409 attendance_off` atau `409 commission_off` berarti fiturnya dimatikan. **Itu bukan daftar kosong.** Simpan salinan Anda.
- Hari tanpa jadwal belum tentu libur. Hari libur punya `kind` `off`.
- Beri tahu kru bahwa datanya dikirim ke sistem lain.
