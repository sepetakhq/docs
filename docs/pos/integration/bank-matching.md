---
title: Cocokkan uang masuk dengan bank
description: Konfirmasi transfer pembeli dari mutasi rekening, cocokkan penarikan Saldo, dan periksa selisih laci kas.
sidebar_position: 14
---

# Cocokkan uang masuk dengan bank

Uang toko sampai lewat jalan yang berbeda, jadi cara mencocokkannya juga berbeda:

| Uang                                        | Masuk ke            | Cocokkan dengan                                               |
| ------------------------------------------- | ------------------- | ------------------------------------------------------------- |
| Transfer pesanan online, dicek toko sendiri | Rekening toko       | `total` pesanan yang menunggu                                 |
| Pembayaran online dan QRIS lewat Sepetak    | Saldo, lalu ditarik | `GET /shops/{shop}/withdrawals`                               |
| Kartu, transfer, dan QRIS toko di Kasir     | Rekening toko       | `payments` di [pesanan](/pos/integration/sales), per `method` |
| Tunai                                       | Laci kas            | `GET /shops/{shop}/cash-shifts`                               |

## Transfer pembeli

Pesanan online dengan transfer manual ditambah beberapa rupiah di `unique_code`, jadi tidak ada dua pesanan terbuka dengan jumlah yang sama. Uangnya terlihat di mutasi? Panggil `POST /shops/{shop}/orders/{id}/confirm-transfer`. Pesanannya menjadi `processing`, lalu pembeli dan pemilik toko mendapat email. Perlu izin **Pembayaran dari luar**.

```python title="transfer-masuk.py"
from sinkron import API, db, json, sesi, toko  # berkas dari /pos/integration/sales, menyalin dulu

MUTASI = [240101, 25000]                                      # uang masuk, dari mutasi bank Anda

shop = f'/shops/{toko[0]}'
menunggu = {}
for (isi,) in db.execute('SELECT isi FROM salinan WHERE daftar = ?', (shop + '/orders',)):
    p = json.loads(isi)
    if p['status'] == 'awaiting_payment' and p['unique_code']:
        menunggu[p['total']] = p

for uang in MUTASI:
    p = menunggu.pop(uang, None)
    if not p:
        print(uang, 'tidak cocok dengan pesanan mana pun: periksa sendiri')
        continue
    r = sesi.post(f"{API}{shop}/orders/{p['id']}/confirm-transfer", json={'amount_received': uang}, timeout=30)
    print(uang, p['number'], r.json()['status'] if r.status_code == 200 else r.text)
```

- Jumlahnya harus sama sampai rupiah terakhir. Lainnya dijawab `409 amount_mismatch`, dan tidak ada yang berubah. Jangan menebak pesanan yang paling dekat.
- `buyer_claimed_at` yang terisi berarti pembeli bilang sudah transfer. Itu bukan bukti.
- Pesanan yang sudah hangus tidak dihidupkan lagi (`409 status_conflict`), karena barangnya mungkin sudah terjual. Beri tahu toko.

## Saldo dan penarikan

Hanya uang yang diterima Sepetak yang masuk Saldo. Toko yang memakai QRIS, transfer, atau mesin kartunya sendiri punya Saldo kosong, dan itu wajar. API hanya membaca; pemilik toko yang menarik uangnya. Perlu izin **Keuangan**.

- `GET /shops/{shop}/balance`: yang bisa ditarik sekarang (`available`) dan yang belum (`pending`).
- `GET /shops/{shop}/balance/entries`: setiap uang masuk dan keluar Saldo. Jumlah seluruh `amount` sama dengan `available` + `pending`. Biaya sudah dikurangkan.
- `GET /shops/{shop}/withdrawals`: penarikan ke rekening. Baris di mutasi bank berjumlah `net_amount`, dengan nomor di `reference`. Sebuah penarikan mengambil dari Saldo, bukan dari penjualan tertentu, jadi tidak ada daftar pesanannya.

```python title="saldo.py"
from sinkron import ambil, db, json, salin, toko  # berkas dari /pos/integration/sales, menyalin dulu

for t in toko:
    shop = f'/shops/{t}'
    def salinan(nama):
        salin(f'{shop}/{nama}')
        return [json.loads(i) for (i,) in db.execute('SELECT isi FROM salinan WHERE daftar = ?', (f'{shop}/{nama}',))]

    saldo = ambil(shop + '/balance')
    print('Saldo', saldo['available'] + saldo['pending'], '= catatan', sum(e['amount'] for e in salinan('balance/entries')))
    for w in salinan('withdrawals'):
        if w['status'] == 'paid':
            print('Cari di mutasi:', w['paid_at'][:10], w['net_amount'], w['reference'])
    for s in salinan('cash-shifts'):
        if s['closed_at'] and s['difference']:
            print('Selisih laci:', s['closed_at'][:10], s['opened_by_name'], s['difference'])
```

## Laci kas

Satu shift adalah satu laci dari dibuka sampai dihitung: `expected_cash` seharusnya, `counted_cash` yang dihitung, dan `difference` selisihnya. Minus berarti kurang. `GET /shops/{shop}/cash-shifts/{id}` membaca satu shift.

- **Selama shift terbuka, `cash_sales` dan `expected_cash` berisi `null`.** Kasir menghitung laci tanpa tahu angkanya, dan API tidak membocorkannya.
- Shift hanya memuat tunai. Metode lain dijumlah dari `payments` pesanan menurut `cash_shift_id`.
- Jangan menjumlah tunai dengan cara itu: penjualan offline bisa datang setelah laci dihitung, dan angka shift tetap seperti saat dihitung.
- `cash_moves` dengan `purpose` `expense` juga ada di [pengeluaran](/pos/integration/expenses), lewat `expense_id`. Bukukan sekali.

Jurnalnya ada di [Bukukan ke jurnal](/pos/integration/journal#dari-penampung-ke-rekening).
