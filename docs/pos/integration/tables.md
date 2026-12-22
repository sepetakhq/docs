---
title: Meja dan reservasi
description: Lihat meja yang kosong, catat reservasi dari website atau bot, dan kirim pesanan tamu ke dapur.
sidebar_position: 32
---

# Meja dan reservasi

Untuk halaman reservasi di website, atau aplikasi pesan dari meja. Menulis perlu izin **Pesanan**; membaca nama tamu perlu **Data pelanggan**. Toko harus menyalakan Meja dan, untuk reservasi, Reservasi.

| Panggilan                                     | Gunanya                                                                                 |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET /shops/{shop}/tables`                    | Meja satu outlet dan keadaannya sekarang                                                |
| `GET /shops/{shop}/reservations`              | Semua reservasi, dengan cursor                                                          |
| `GET /shops/{shop}/reservations/{id}`         | Satu reservasi                                                                          |
| `POST /shops/{shop}/reservations`             | Reservasi baru                                                                          |
| `PATCH /shops/{shop}/reservations/{id}`       | Ubah jam, jumlah tamu, meja, atau nama. Mengganti HP juga perlu izin **Data pelanggan** |
| `POST /shops/{shop}/reservations/{id}/cancel` | Batalkan. Mejanya kosong lagi                                                           |

## Reservasi

Program ini mencari meja yang cukup dan belum dipesan pada jam itu, lalu mencatat reservasinya.

```python title="reservasi.py"
import sys
from datetime import datetime, timedelta, timezone
from sinkron import API, ambil, db, json, salin, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

NOMOR, TAMU = sys.argv[1] if len(sys.argv) > 1 else 'web-1', 4
MULAI = datetime.now(timezone.utc).replace(hour=12, minute=0, second=0, microsecond=0) + timedelta(days=2)  # 19.00 WIB
SELESAI = MULAI + timedelta(minutes=90)

shop = f'/shops/{toko[0]}'
salin(shop + '/reservations')
terisi = set()
for (isi,) in db.execute('SELECT isi FROM salinan WHERE daftar = ?', (shop + '/reservations',)):
    r = json.loads(isi)
    if r['external_id'] == NOMOR:
        print(NOMOR, 'sudah ada:', r['status'], r['starts_at'], r['table_name'])
        sys.exit()
    mulai = datetime.fromisoformat(r['starts_at'].replace('Z', '+00:00'))
    if r['status'] in ('booked', 'seated') and mulai < SELESAI and MULAI < mulai + timedelta(minutes=r['duration_minutes']):
        terisi.add(r['table_id'])

cocok = [m for m in ambil(shop + '/tables')['data'] if m['active'] and m['seats'] >= TAMU and m['id'] not in terisi]
if not cocok:
    sys.exit('Penuh. Tawarkan jam lain.')
meja = min(cocok, key=lambda m: m['seats'])
r = sesi.post(API + shop + '/reservations', timeout=30, json={
    'external_id': NOMOR, 'table_id': meja['id'], 'party_size': TAMU, 'starts_at': MULAI.isoformat(),
    'customer': {'name': 'Nadia', 'phone': '081234567890'}, 'note': 'Kursi bayi satu'})
if r.status_code not in (200, 201):
    sys.exit(f'{r.status_code} {r.text}')
print(r.json()['status'], r.json()['starts_at'], r.json()['table_name'])   # kabari tamunya
```

- Paling banyak 300 reservasi baru per jam per toko. Kiriman ulang tidak dihitung.
- Reservasinya langsung jadi, dan Kasir outlet itu diberi tahu. **Tamu tidak kami kabari**, juga saat jamnya berubah. Itu tugas Anda.
- Sepetak hanya menolak dua reservasi di meja yang sama (`409 table_taken`). Berapa tamu yang sanggup dilayani toko, tanyakan ke toko.
- Tanpa `table_id`, toko yang memilih mejanya. Tanpa `duration_minutes`, meja dipegang 90 menit.
- `external_id` adalah nomor Anda, sekali pakai, tanpa nama atau nomor HP di dalamnya.
- Tamu minta datanya dihapus? Reservasinya datang lagi tanpa nama. Hapus juga di sistem Anda.
- Hanya yang masih `booked` yang bisa diubah atau dibatalkan. Outletnya tidak bisa diganti: batalkan, lalu buat lagi.

## Pesanan dari meja

`POST /shops/{shop}/orders` dengan `pay_by` `at_kasir` dan `table_id`. Dapur langsung melihatnya, dan tamu membayar di akhir.

```python title="meja.py"
import sys
from datetime import date
from sinkron import API, ambil, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

shop = f'/shops/{toko[0]}'
meja = next(m for m in ambil(shop + '/tables')['data'] if m['active'])
kopi = next(p for p in ambil(shop + '/menu')['products'] if p['name'] == 'Kopi Susu Gula Aren' and p['orderable'])
r = sesi.post(API + shop + '/orders', timeout=30, json={
    'external_id': f'meja-{date.today()}-1',                  # satu nomor untuk tiap ronde
    'pay_by': 'at_kasir',
    'table_id': meja['id'],
    'covers': 2,
    'lines': [{'product_id': kopi['id'], 'variant_id': next(v['id'] for v in kopi['variants'] if v['orderable']), 'qty': 1}],
})
if r.status_code not in (200, 201):
    sys.exit(f'{r.status_code} {r.text}')
print(r.json()['number'], r.json()['table_name'], r.json()['total'])
```

- Tamu menambah? Kirim pesanan baru untuk meja yang sama. Meja yang tidak `free` tetap menerima pesanan.
- Harganya selalu harga toko, ditambah pajak dan biaya layanan. Mau menunjukkan totalnya dulu? [Hitung](/pos/integration/create-order) dengan `table_id` yang sama.
- Pesanannya tidak punya halaman pembeli: `track_url` berisi `null`.
- Salah kirim? Selama belum dibayar, hanya Kasir yang bisa membatalkannya, lewat Meja. API menjawab `409 void_required`.
- Tamu membayar di Kasir. Membayar dengan transfer, QRIS toko, atau mesin EDC di luar Kasir? [Catat pembayarannya](/pos/integration/edit-order#catat-pembayaran).
- `as_of` pada daftar meja biasanya `null`. Kalau berisi waktu, Komputer kasir outlet itu tidak tersambung sejak saat itu, jadi pesanan setelahnya belum terlihat.
