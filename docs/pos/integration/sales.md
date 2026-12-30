---
title: Salin penjualan
description: Cara menyalin semua pesanan dengan cursor supaya salinan Anda selalu benar, termasuk penjualan offline dan pembatalan.
sidebar_position: 10
---

# Salin penjualan

`GET /shops/{shop}/orders` mengirim semua pesanan sekali, lalu setiap perubahannya. Online, Kasir, dan meja ada di satu daftar.

## Caranya

```text
cursor = yang tersimpan        (pertama kali: kosong)
ulangi:
    GET /shops/{shop}/orders?limit=100&cursor=...
    simpan tiap pesanan menurut id, ganti yang lama seluruhnya
    simpan next_cursor         (di transaksi database yang sama)
sampai has_more = false
```

Jalankan tiap beberapa menit atau tiap malam. Kodenya sama.

Perlu lebih cepat? [Webhook](/pos/integration/webhooks) memberi tahu kapan harus menjalankannya.

Empat aturan:

1. **Berhenti hanya saat `has_more` bernilai `false`.** `next_cursor` selalu ada, juga di halaman terakhir, dan satu halaman boleh berisi kurang dari `limit`.
2. **Ganti pesanan seluruhnya, jangan digabung.** Kalau pembeli minta datanya dihapus, pesanan dikirim ulang dengan `customer: null`. Salinan Anda harus ikut kosong.
3. **Pesanan yang sama boleh datang lebih dari sekali.** Menyimpan menurut `id` membuatnya aman.
4. **Baris dengan `deleted: true`** hanya berisi `id`. Hapus dari salinan Anda.

Cursor tidak pernah kedaluwarsa. Server Anda mati seminggu? Lanjutkan dari cursor terakhir.

## Jangan mengambil menurut tanggal

Tanggal penjualan tidak menunjukkan apa yang baru:

- **Penjualan offline datang terlambat.** Kasir berjualan tanpa internet hari Selasa, datanya sampai Kamis. `sale_date` tetap Selasa, `synced_at` berisi Kamis.
- **Pembatalan mengubah hari lama.** Penjualan Selasa dibatalkan Rabu. Pesanan datang lagi dengan `status` `cancelled`, `is_sale` `false`, dan `sale_total` 0.

Cursor menangani keduanya.

Perlu penjualan satu hari saja? Salin semuanya dengan cursor, lalu saring salinan Anda menurut `sale_date` dan `is_sale`. `sale_date` adalah hari pesanan itu dibayar, sama dengan di Laporan. [Contohnya di bawah](#penjualan-satu-hari).

## Program lengkap

Program ini menyalin pesanan, produk, dan stok semua toko di kunci Anda ke satu berkas SQLite. Jalankan berkali-kali: hanya perubahan yang diambil. Kalau ada toko yang paketnya habis atau dinonaktifkan, program menyebutnya dan berhenti dengan kode 1, supaya jadwal Anda bisa memberi tahu orang.

### Python

```python title="sinkron.py"
import json, os, sqlite3, sys, time
import requests

API = 'https://api.sepetak.com/merchant/v1'
sesi = requests.Session()
sesi.headers['Authorization'] = 'Bearer ' + os.environ['SEPETAK_KEY']

def ambil(path, **query):
    for tunggu in (2, 4, 8, 16, 32, 0):          # 0: percobaan terakhir
        try:
            r = sesi.get(API + path, params=query, timeout=30)
        except requests.RequestException as e:
            masalah, jeda = str(e), tunggu
        else:
            if r.status_code == 200:
                return r.json()
            masalah, jeda = f'{r.status_code} {r.text}', int(r.headers.get('Retry-After', tunggu))
            if r.status_code != 429 and r.status_code < 500:
                break                            # 4xx lain: mengulang tidak menolong
        if tunggu:
            time.sleep(jeda)
    sys.exit(masalah)

db = sqlite3.connect('toko.db')
db.execute('CREATE TABLE IF NOT EXISTS salinan (daftar TEXT, id TEXT, isi TEXT, PRIMARY KEY (daftar, id))')
db.execute('CREATE TABLE IF NOT EXISTS posisi (daftar TEXT PRIMARY KEY, cursor TEXT)')

def salin(daftar):
    while True:
        simpan = db.execute('SELECT cursor FROM posisi WHERE daftar = ?', (daftar,)).fetchone()
        hal = ambil(daftar, limit=100, cursor=simpan[0] if simpan else '')
        with db:                                 # data dan cursor dalam satu transaksi
            for baris in hal['data']:
                if baris.get('deleted'):
                    db.execute('DELETE FROM salinan WHERE daftar = ? AND id = ?', (daftar, baris['id']))
                else:
                    db.execute('REPLACE INTO salinan VALUES (?, ?, ?)', (daftar, baris['id'], json.dumps(baris)))
            db.execute('REPLACE INTO posisi VALUES (?, ?)', (daftar, hal['next_cursor']))
        print(daftar.split('/')[-1], len(hal['data']))
        if not hal['has_more']:
            return

semua = ambil('/key')['shops']
toko = [t['id'] for t in semua if t['status'] == 'active']
for t in toko:
    for nama in ('orders', 'products', 'stock'):
        salin(f'/shops/{t}/{nama}')

berhenti = [f"{t['name']}: {t['status']}" for t in semua if t['status'] != 'active']
if berhenti:                                     # jangan diam: salinannya tidak bertambah lagi
    sys.exit('Tidak disalin. ' + ', '.join(berhenti))
```

### Penjualan satu hari

Menyalin dulu, lalu menulis penjualan kemarin ke `kemarin.csv`. Tanggal lain ditulis di belakang perintahnya: `python3 kemarin.py 2026-12-20`. Satu baris per barang, jadi total pesanan di kolom terakhir berulang: jangan dijumlah.

```python title="kemarin.py"
import csv
from datetime import date, timedelta
from sinkron import db, json, sys                # menyalin dulu

hari = sys.argv[1] if len(sys.argv) > 1 else str(date.today() - timedelta(days=1))
total = 0
with open('kemarin.csv', 'w', newline='') as f:
    tulis = csv.writer(f)
    tulis.writerow(['nomor', 'barang', 'jumlah', 'total_pesanan'])
    for (isi,) in db.execute("SELECT isi FROM salinan WHERE daftar LIKE '%/orders'"):
        p = json.loads(isi)
        if p['sale_date'] == hari and p['is_sale']:
            total += p['sale_total']
            for b in p['lines']:
                tulis.writerow([p['number'], b['name'], b['qty'], p['sale_total']])
print(hari, 'total', total)
```

### PHP

```php title="sinkron.php"
<?php
function ambil(string $path): array {
    foreach ([2, 4, 8, 16, 32, 0] as $tunggu) {          // 0: percobaan terakhir
        $jeda = $tunggu;
        $c = curl_init('https://api.sepetak.com/merchant/v1' . $path);
        curl_setopt_array($c, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . getenv('SEPETAK_KEY')],
            CURLOPT_HEADERFUNCTION => function ($c, $h) use (&$jeda) {
                if (stripos($h, 'Retry-After:') === 0) $jeda = (int) substr($h, 12);
                return strlen($h);
            },
        ]);
        $isi = curl_exec($c);
        $status = curl_getinfo($c, CURLINFO_RESPONSE_CODE);   // 0: tidak tersambung
        if ($status === 200) return json_decode($isi, true);
        if ($status >= 400 && $status < 500 && $status !== 429) break;
        if ($tunggu) sleep($jeda);
    }
    fwrite(STDERR, "$status $isi\n");
    exit(1);
}

$db = new PDO('sqlite:toko-php.db');
$db->exec('CREATE TABLE IF NOT EXISTS salinan (daftar TEXT, id TEXT, isi TEXT, PRIMARY KEY (daftar, id))');
$db->exec('CREATE TABLE IF NOT EXISTS posisi (daftar TEXT PRIMARY KEY, cursor TEXT)');
$baca = $db->prepare('SELECT cursor FROM posisi WHERE daftar = ?');
$hapus = $db->prepare('DELETE FROM salinan WHERE daftar = ? AND id = ?');
$ganti = $db->prepare('REPLACE INTO salinan VALUES (?, ?, ?)');
$maju = $db->prepare('REPLACE INTO posisi VALUES (?, ?)');

$berhenti = [];
foreach (ambil('/key')['shops'] as $toko) {
    if ($toko['status'] !== 'active') {                  // jangan diam: salinannya tidak bertambah lagi
        $berhenti[] = "{$toko['name']}: {$toko['status']}";
        continue;
    }
    foreach (['orders', 'products', 'stock'] as $nama) {
        $daftar = "/shops/{$toko['id']}/$nama";
        do {
            $baca->execute([$daftar]);
            $cursor = $baca->fetchColumn() ?: '';
            $baca->closeCursor();
            $hal = ambil("$daftar?limit=100&cursor=" . urlencode($cursor));
            $db->beginTransaction();                     // data dan cursor sekaligus
            foreach ($hal['data'] as $baris) {
                if (!empty($baris['deleted'])) $hapus->execute([$daftar, $baris['id']]);
                else $ganti->execute([$daftar, $baris['id'], json_encode($baris)]);
            }
            $maju->execute([$daftar, $hal['next_cursor']]);
            $db->commit();
            echo "$nama ", count($hal['data']), "\n";
        } while ($hal['has_more']);
    }
}
if ($berhenti) {
    fwrite(STDERR, 'Tidak disalin. ' . implode(', ', $berhenti) . "\n");
    exit(1);
}
```

## Tidak bisa menyimpan cursor?

Beberapa alat otomasi tidak punya tempat menyimpan. Pakai `changed_since` dengan waktu dua hari lalu, sekali tiap malam, dan simpan menurut `id` seperti biasa. Data yang terulang tidak masalah.

```js title="malam.mjs"
const API = 'https://api.sepetak.com/merchant/v1';
const headers = {Authorization: `Bearer ${process.env.SEPETAK_KEY}`};
const ambil = async (path) => {
  const r = await fetch(API + path, {headers, signal: AbortSignal.timeout(30_000)});
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
};

const toko = (await ambil('/key')).shops[0].id;
const sejak = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
const pesanan = new Map(); // ganti dengan tabel atau sheet Anda
let hal = {next_cursor: ''};
do {
  hal = await ambil(
    `/shops/${toko}/orders?limit=200&changed_since=${sejak}&cursor=${encodeURIComponent(hal.next_cursor)}`,
  );
  for (const p of hal.data) pesanan.set(p.id, p);
} while (hal.has_more);
console.log(pesanan.size, 'pesanan baru atau berubah sejak', sejak);
```

`changed_since` dihitung dari saat perubahan sampai ke Sepetak, jadi penjualan offline dan pembatalan ikut. Wajar kalau pesanan lama ikut datang. Kalau alat Anda mati lebih dari dua hari, jalankan sekali dengan waktu yang lebih lama.

Waktunya harus lengkap dengan zona, misalnya `2026-12-18T00:00:00Z`. Tanda `+` di alamat ditulis `%2B`.

## Mencocokkan dengan Laporan

| Di backoffice                              | Dari pesanan                                                         |
| ------------------------------------------ | -------------------------------------------------------------------- |
| Laporan › Penjualan, **Total dibayar**     | Jumlah `sale_total`                                                  |
| **Pesanan dibayar**                        | Banyaknya pesanan dengan `is_sale` `true`                            |
| Laporan › Pajak                            | Jumlah `tax_amount`, tanpa pesanan online                            |
| Laporan › Laba-rugi, **Pendapatan bersih** | `sale_total` − `tax_amount` − `courier_cost`. Biaya layanan termasuk |
| Laba-rugi, harga modal                     | Tiap baris `unit_cost` × `qty`, dibulatkan ke rupiah, lalu dijumlah  |
| Laba-rugi, biaya pembayaran                | Jumlah `payments[].fee`                                              |
| Laba-rugi, komisi ojol                     | Jumlah `ojol.fee`                                                    |

Semuanya hanya dari pesanan dengan `is_sale` `true`, menurut `sale_date`. Baris dengan `unit_cost` `null` dijual sebelum harga modalnya diisi; Laba-rugi memperkirakannya dari harga modal sekarang dan menyebutnya di `cost_of_goods_estimated`. Biaya toko ada di [Pengeluaran](/pos/integration/expenses), barang terbuang di [laporan laba-rugi](/pos/integration/reports).

Satu angka memang berbeda: **Menurut metode**. Untuk pesanan dengan DP, Laporan menaruh seluruh nilainya di metode pelunasan. API menyebut tiap pembayaran di metodenya sendiri.

Hanya perlu angkanya? Ambil langsung dari [Laporan](/pos/integration/reports). Perlu jurnalnya? Lanjut ke [Bukukan ke jurnal](/pos/integration/journal).

## Daftar lain dengan cara yang sama

`sinkron.py` bisa menyalin semua daftar ini. Tambahkan namanya di baris `for nama in`:

| Nama                                            | Isi                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------- |
| `customers`                                     | [Pelanggan](/pos/integration/customers)                             |
| `expenses`                                      | [Pengeluaran](/pos/integration/expenses)                            |
| `cash-shifts`, `balance/entries`, `withdrawals` | [Shift kasir, Saldo, dan penarikan](/pos/integration/bank-matching) |
| `transfers`                                     | [Transfer antar-outlet](/pos/integration/transfers)                 |
| `suppliers`, `purchase-orders`                  | [Pemasok & pesan barang](/pos/integration/purchases)                |
| `reservations`                                  | [Reservasi](/pos/integration/tables)                                |
| `promotions`                                    | [Promosi dan voucher](/pos/integration/promotions)                  |

Tiap daftar punya cursor sendiri. Pembacaan pertama yang kosong tetap menjawab `has_more` `true`: tanya sekali lagi.
