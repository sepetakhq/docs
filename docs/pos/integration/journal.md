---
title: Bukukan ke jurnal
description: Dari pesanan API Integrasi ke jurnal yang seimbang, termasuk pajak, biaya pembayaran, DP, dan pembatalan, dengan program dan contoh satu minggu.
sidebar_position: 13
---

# Bukukan ke jurnal

Untuk ERP dan akuntansi. Halaman ini melanjutkan [Salin penjualan](/pos/integration/sales): pesanannya sudah tersalin, sekarang dibukukan.

Satu penjualan menghasilkan paling banyak dua dokumen: penjualannya, lalu pembatalannya. Pesanan dengan DP punya satu lagi, saat DP diterima. Sumbernya:

| Bagian jurnal              | Dari                                                            | Debit atau kredit                  |
| -------------------------- | --------------------------------------------------------------- | ---------------------------------- |
| Kas, QRIS, bank, kartu     | `payments[].amount` + `cash_rounding` − `fee`, per `method`     | Debit                              |
| Biaya pembayaran           | `payments[].fee`                                                | Debit                              |
| Komisi ojol                | `ojol.fee`                                                      | Debit, kurangi dari penampung ojol |
| Pembulatan kas             | `payments[].cash_rounding`                                      | Kredit; minus berarti debit        |
| Utang pajak                | `tax_amount`                                                    | Kredit                             |
| Pendapatan layanan         | `service_charge`                                                | Kredit                             |
| Titipan kurir              | `courier_cost`                                                  | Kredit                             |
| Penjualan                  | `sale_total` − `tax_amount` − `service_charge` − `courier_cost` | Kredit                             |
| Biaya yang dibayar pembeli | `buyer_fee`                                                     | Kurangi dari penampungnya          |
| Kode unik transfer         | `unique_code`                                                   | Kredit, pendapatan lain            |

## Petakan akun dulu

`GET /shops/{shop}` menyebut cara bayar dan aplikasi yang dipakai toko. Buat satu akun penampung untuk tiap `payment_methods[].code`. Pesanan dari aplikasi memakai `method` `OJOL`. Mau satu akun untuk tiap aplikasi? Pisahkan menurut `ojol.app`, dan petakan dari `apps[].id`.

Pesanan lama bisa memakai metode yang sudah dimatikan. Sediakan satu akun untuk yang belum dipetakan, dan periksa isinya.

## Yang sering salah

- **`tax_amount` masuk akun pajak**, bukan `tax_added`. `tax_added` hanya bagian yang ditambahkan di atas harga. Untuk PPN yang sudah termasuk harga, `tax_added` bernilai 0 sementara pajaknya tetap ada.
- **Pembayaran berjumlah `total`, bukan `sale_total`.** `total` = `sale_total` + `buyer_fee` + `unique_code`.
- **Pembatalan dibalik dari jurnal Anda sendiri**, di tanggal `cancelled_at`. Setelah batal, `sale_total` menjadi 0.
- **Dibuat dan dibatalkan sebelum sempat Anda salin?** Tidak perlu dibukukan, sama seperti di Laporan. Perlu kedua dokumennya? `total`, `tax_amount`, dan `payments` tetap terisi setelah batal.
- **Biaya pembayaran ikut dibalik** saat penjualan batal, karena Laba-rugi juga tidak menghitungnya. Kalau payment gateway tetap memotongnya, catat sendiri.
- **DP belum penjualan.** Selama pesanan belum lunas, `is_sale` bernilai `false` dan DP ada di `payments` dengan `kind` `deposit`.

## DP

| Kejadian                       | Debit                                            | Kredit                            |
| ------------------------------ | ------------------------------------------------ | --------------------------------- |
| DP diterima                    | Penampung dan biaya                              | Uang muka pelanggan               |
| Pesanan lunas                  | Uang muka pelanggan, dan penampung untuk sisanya | Penjualan, pajak, dan lainnya     |
| Batal setelah lunas            | Balik jurnal penjualannya                        | DP kembali ke uang muka pelanggan |
| DP dikembalikan, setelah batal | Uang muka pelanggan                              | Kas atau bank, dicatat sendiri    |
| DP ditahan toko, setelah batal | Uang muka pelanggan                              | Pendapatan lain, dicatat sendiri  |

API tidak menyebut apakah DP pesanan yang batal dikembalikan atau ditahan. Tanyakan ke toko, lalu kosongkan sisa uang mukanya.

## Dari penampung ke rekening

Penjualan mengisi penampung. Uangnya sampai belakangan, dan sumbernya ada di [Cocokkan uang masuk dengan bank](/pos/integration/bank-matching).

| Kejadian                                                    | Dari                                   | Debit                                           | Kredit                                      |
| ----------------------------------------------------------- | -------------------------------------- | ----------------------------------------------- | ------------------------------------------- |
| Penarikan Saldo sampai (`status` `paid`, tanggal `paid_at`) | `withdrawals`                          | Bank `net_amount`, biaya penarikan `fee_amount` | Penampung metode yang masuk Saldo, `amount` |
| Koreksi Saldo oleh Sepetak                                  | `balance/entries`, `kind` `adjustment` | Penampung itu                                   | Pendapatan lain. Minus: dibalik             |
| Aplikasi ojol mentransfer                                   | Mutasi bank                            | Bank                                            | Penampung OJOL                              |
| Laci dihitung                                               | `cash-shifts`                          | Selisih kas, kalau `difference` minus           | Penampung CASH. Lebih: dibalik              |

Yang masuk Saldo adalah pembayaran yang punya baris `order_credit` di `balance/entries`; `order_id` menunjuk pesanannya, `bill_number` tagihan mejanya. `amount` di sana sudah dikurangi biaya, sama dengan `payments[].amount` − `payments[].fee`.

## Pengeluaran

Dari [daftar pengeluaran](/pos/integration/expenses), di tanggal `spent_on`:

| `kind`           | Debit                              | Kredit                |
| ---------------- | ---------------------------------- | --------------------- |
| `expense`        | Biaya menurut `category`, `amount` | Utang usaha, `amount` |
| `stock_purchase` | Persediaan, `amount`               | Utang usaha, `amount` |

Lalu tiap `payments[]` di tanggal `paid_on`: debit Utang usaha, kredit bank atau kas. Untuk `source` `drawer`, kreditnya penampung CASH. Uang itu juga muncul di `cash_moves` shiftnya, jadi bukukan sekali. Gaji (`payroll`) mungkin sudah dibukukan software gaji Anda.

Tagihan `receipt` yang belum dibayar bisa berubah `amount`-nya atau terhapus saat bisnis [membetulkan barang yang datang](/pos/integration/expenses). Bandingkan dengan yang sudah Anda bukukan, lalu bukukan selisihnya. Terhapus: balik seluruhnya.

## Program jurnal

Program ini menjalankan `sinkron.py` dulu, lalu membukukan selisih antara yang seharusnya dan yang sudah tercatat. Pesanan baru, pembatalan, dan biaya yang menyusul memakai jalan yang sama, dan menjalankannya dua kali tidak menggandakan apa pun.

```python title="jurnal.py"
from collections import Counter
from datetime import datetime
from zoneinfo import ZoneInfo
from sinkron import ambil, db, json, toko  # berkas dari /pos/integration/sales, menyalin dulu

BUKU_DIBUKA = '2026-12-01'                     # hari pertama yang belum ditutup

def jurnal(p):                                 # akun: rupiah, debit plus, kredit minus
    j = Counter()
    if not p['is_sale']:                       # belum lunas atau batal: hanya DP yang tinggal
        for b in p['payments']:
            if b['kind'] == 'deposit':
                j['Penampung ' + b['method']] += b['amount'] - b['fee']
                j['Biaya pembayaran'] += b['fee']
                j['Uang muka pelanggan'] -= b['amount']
        return j
    for b in p['payments']:
        j['Penampung ' + b['method']] += b['amount'] + b['cash_rounding'] - b['fee']
        j['Biaya pembayaran'] += b['fee']
        j['Pembulatan kas'] -= b['cash_rounding']
    if p['buyer_fee']:
        j['Penampung ' + p['payments'][-1]['method']] -= p['buyer_fee']
    if p['ojol']:
        j['Penampung OJOL'] -= p['ojol']['fee']
        j['Komisi ojol'] += p['ojol']['fee']
    j['Utang pajak'] -= p['tax_amount']
    j['Pendapatan layanan'] -= p['service_charge']
    j['Titipan kurir'] -= p['courier_cost']
    j['Pendapatan lain'] -= p['unique_code']
    j['Penjualan'] -= p['sale_total'] - p['tax_amount'] - p['service_charge'] - p['courier_cost']
    assert sum(j.values()) == 0, p['number']
    return j

db.execute('CREATE TABLE IF NOT EXISTS jurnal (pesanan TEXT, tanggal TEXT, outlet TEXT, akun TEXT, rupiah INTEGER)')
for t in toko:
    zona = {o['id']: ZoneInfo(o['time_zone']) for o in ambil(f'/shops/{t}/outlets')['data']}
    for (isi,) in db.execute('SELECT isi FROM salinan WHERE daftar = ?', (f'/shops/{t}/orders',)).fetchall():
        p = json.loads(isi)
        sudah = Counter(dict(db.execute(
            'SELECT akun, SUM(rupiah) FROM jurnal WHERE pesanan = ? GROUP BY akun', (p['id'],))))
        harus = jurnal(p)
        beda = {a: harus[a] - sudah[a] for a in {*harus, *sudah} if harus[a] != sudah[a]}
        if not beda:
            continue
        if p['is_sale']:
            tanggal = p['sale_date']
        else:                                  # batal, atau DP diterima: harinya di jam outlet
            saat = p['cancelled_at'] if p['cancelled_at'] and sudah else p['payments'][-1]['paid_at']
            tanggal = datetime.fromisoformat(saat.replace('Z', '+00:00')).astimezone(zona[p['outlet_id']]).date().isoformat()
        tanggal = max(tanggal, BUKU_DIBUKA)    # bulan yang sudah ditutup tidak disentuh
        with db:
            db.executemany('INSERT INTO jurnal VALUES (?, ?, ?, ?, ?)',
                           [(p['id'], tanggal, p['outlet_id'], a, n) for a, n in beda.items()])

for tanggal, akun, n in db.execute(
        'SELECT tanggal, akun, SUM(rupiah) n FROM jurnal GROUP BY tanggal, akun HAVING n != 0 ORDER BY tanggal, n DESC'):
    print(tanggal, f'{akun:22}', f'{n:>12,}')
```

## Contoh satu minggu

Manis Bakes, 14 sampai 20 Desember 2026, dua outlet: Pusat dan Stasiun.

| Yang terjadi                                                                   | Yang dikirim API                                                                             |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Senin, tunai 47.300, kas menerima 47.000                                       | `total` 47300, `cash_rounding` −300                                                          |
| Senin, kopi 50.000 + layanan 2.500 + PB1, dibayar tunai 30.000 dan QRIS 27.750 | `sale_total` 57750, `service_charge` 2500, `tax_amount` 5250, dua baris di `payments`        |
| Senin, kue 550.000. DP QRIS 200.000, sisanya tunai Kamis                       | Senin `is_sale` `false`, `deposit_paid` 200000. Kamis `sale_total` 550000, `sale_date` Kamis |
| Selasa, QRIS 110.000, PPN 11% sudah termasuk                                   | `tax_amount` 10901, `tax_added` 0                                                            |
| Selasa, tunai 24.200, dibatalkan Rabu                                          | Selasa `sale_total` 24200. Rabu datang lagi: `is_sale` `false`, `sale_total` 0               |
| Selasa, tunai 33.000 tanpa internet, sampai Kamis                              | `sale_date` Selasa, `synced_at` Kamis                                                        |
| Selasa, DP QRIS 100.000, pesanannya dibatalkan Jumat, DP ditahan               | `is_sale` `false`, `deposit_paid` 100000, DP tetap di `payments`                             |
| Rabu, GoFood 120.000, komisi 24.000                                            | `method` `OJOL`, `ojol.fee` 24000                                                            |
| Rabu, dua pesanan meja dibayar dengan satu QRIS 110.000                        | Masing-masing 44000 dan 66000, `bill_number` sama, `fee` sudah dibagi                        |
| Jumat, online 150.000 + kurir 18.000, pembeli membayar biaya 4.000             | `total` 172000, `sale_total` 168000, `buyer_fee` 4000                                        |
| Jumat, 1,25 kg à 160.000 + PB1                                                 | `qty` 1.25, `unit` `kg`, `line_total` 200000, `sale_total` 220000                            |

Dijumlah menurut `sale_date` dan `outlet_id`, hanya yang `is_sale` bernilai `true`:

| Hari, outlet    |  `sale_total` | `tax_amount` | `service_charge` | `courier_cost` | Pendapatan bersih |
| --------------- | ------------: | -----------: | ---------------: | -------------: | ----------------: |
| Senin, Pusat    |       105.050 |        9.550 |            2.500 |              0 |            95.500 |
| Selasa, Stasiun |       143.000 |       13.901 |                0 |              0 |           129.099 |
| Rabu, Pusat     |       230.000 |       10.000 |                0 |              0 |           220.000 |
| Kamis, Pusat    |       550.000 |       50.000 |                0 |              0 |           500.000 |
| Jumat, Pusat    |       388.000 |       20.000 |                0 |         18.000 |           350.000 |
| **Seminggu**    | **1.416.050** |  **103.451** |        **2.500** |     **18.000** |     **1.294.599** |

Jurnal dari program di atas untuk minggu itu:

| Akun                |         Debit |        Kredit |
| ------------------- | ------------: | ------------: |
| Penampung CASH      |       460.000 |               |
| Penampung QRIS      |       543.916 |               |
| Penampung EDC_DEBIT |       220.000 |               |
| Penampung BCA       |       168.000 |               |
| Penampung OJOL      |        96.000 |               |
| Komisi ojol         |        24.000 |               |
| Biaya pembayaran    |         3.834 |               |
| Pembulatan kas      |           300 |               |
| Penjualan           |               |     1.292.099 |
| Utang pajak         |               |       103.451 |
| Uang muka pelanggan |               |       100.000 |
| Titipan kurir       |               |        18.000 |
| Pendapatan layanan  |               |         2.500 |
| **Jumlah**          | **1.516.050** | **1.516.050** |
