---
title: Salin penjualan
description: Cara menyalin semua pesanan dengan cursor supaya salinan Anda selalu benar, termasuk penjualan offline dan pembatalan, lalu membukukannya ke jurnal.
sidebar_position: 10
---

# Salin penjualan

`GET /shops/{shop}/orders` mengirim semua pesanan sekali, lalu setiap perubahannya. Online, Kasir, dan meja ada di satu daftar.

## Caranya

```text
cursor = yang tersimpan        (pertama kali: kosong)
ulangi:
    GET /shops/{shop}/orders?limit=200&cursor=...
    simpan tiap pesanan menurut id, ganti yang lama seluruhnya
    simpan next_cursor         (di transaksi database yang sama)
sampai has_more = false
```

Jalankan tiap beberapa menit atau tiap malam. Kodenya sama.

<!-- part:webhook -->

Perlu lebih cepat? [Webhook](/merchant/webhook) memberi tahu kapan harus menjalankannya.

<!-- /part -->

Empat aturan:

1. **Berhenti hanya saat `has_more` bernilai `false`.** `next_cursor` selalu ada, juga di halaman terakhir.
2. **Ganti pesanan seluruhnya, jangan digabung.** Kalau pembeli minta datanya dihapus, pesanan dikirim ulang dengan `customer: null`. Salinan Anda harus ikut kosong.
3. **Pesanan yang sama boleh datang lebih dari sekali.** Menyimpan menurut `id` membuatnya aman.
4. **Baris dengan `deleted: true`** hanya berisi `id`. Hapus dari salinan Anda.

Cursor tidak pernah kedaluwarsa. Server Anda mati seminggu? Lanjutkan dari cursor terakhir.

## Jangan mengambil menurut tanggal

Tanggal penjualan tidak menunjukkan apa yang baru:

- **Penjualan offline datang terlambat.** Kasir berjualan tanpa internet hari Selasa, datanya sampai Kamis. `sale_date` tetap Selasa, `synced_at` berisi Kamis.
- **Pembatalan mengubah hari lama.** Penjualan Selasa dibatalkan Rabu. Pesanan datang lagi dengan `status` `cancelled`, `is_sale` `false`, dan `sale_total` 0.

Cursor menangani keduanya.

## Program lengkap

Program ini menyalin pesanan, produk, dan stok semua toko di kunci Anda ke satu berkas SQLite. Jalankan berkali-kali: hanya perubahan yang diambil. Kalau ada toko yang paketnya habis atau dinonaktifkan, program menyebutnya dan berhenti dengan kode 1, supaya jadwal Anda bisa memberi tahu orang.

### Python

```python title="sinkron.py"
import json, os, sqlite3, sys, time
import requests

API = 'https://api.sepetak.com/api/merchant/v1'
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

### PHP

```php title="sinkron.php"
<?php
function ambil(string $path): array {
    foreach ([2, 4, 8, 16, 32, 0] as $tunggu) {          // 0: percobaan terakhir
        $jeda = $tunggu;
        $c = curl_init('https://api.sepetak.com/api/merchant/v1' . $path);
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
const API = 'https://api.sepetak.com/api/merchant/v1';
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

## Membukukan ke jurnal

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

Yang sering salah:

- **`tax_amount` masuk akun pajak**, bukan `tax_added`. `tax_added` hanya bagian yang ditambahkan di atas harga. Untuk PPN yang sudah termasuk harga, `tax_added` bernilai 0 sementara pajaknya tetap ada.
- **Pembayaran berjumlah `total`, bukan `sale_total`.** `total` = `sale_total` + `buyer_fee` + `unique_code`.
- **Pembatalan dibalik dari jurnal Anda sendiri**, di tanggal `cancelled_at`. Setelah batal, `sale_total` menjadi 0.
- **Dibuat dan dibatalkan sebelum sempat Anda salin?** Tidak perlu dibukukan, sama seperti di Laporan. Perlu kedua dokumennya? `total`, `tax_amount`, dan `payments` tetap terisi setelah batal.
- **Biaya pembayaran ikut dibalik** saat penjualan batal, karena Laba-rugi juga tidak menghitungnya. Kalau payment gateway tetap memotongnya, catat sendiri.
- **DP belum penjualan.** Selama pesanan belum lunas, `is_sale` bernilai `false` dan DP ada di `payments` dengan `kind` `deposit`.

### DP

| Kejadian                       | Debit                                            | Kredit                            |
| ------------------------------ | ------------------------------------------------ | --------------------------------- |
| DP diterima                    | Penampung dan biaya                              | Uang muka pelanggan               |
| Pesanan lunas                  | Uang muka pelanggan, dan penampung untuk sisanya | Penjualan, pajak, dan lainnya     |
| Batal setelah lunas            | Balik jurnal penjualannya                        | DP kembali ke uang muka pelanggan |
| DP dikembalikan, setelah batal | Uang muka pelanggan                              | Kas atau bank, dicatat sendiri    |
| DP ditahan toko, setelah batal | Uang muka pelanggan                              | Pendapatan lain, dicatat sendiri  |

API tidak menyebut apakah DP pesanan yang batal dikembalikan atau ditahan. Tanyakan ke toko, lalu kosongkan sisa uang mukanya.

### Program jurnal

Program ini menjalankan `sinkron.py` dulu, lalu membukukan selisih antara yang seharusnya dan yang sudah tercatat. Pesanan baru, pembatalan, dan biaya yang menyusul memakai jalan yang sama, dan menjalankannya dua kali tidak menggandakan apa pun.

```python title="jurnal.py"
from collections import Counter
from datetime import datetime
from zoneinfo import ZoneInfo
from sinkron import ambil, db, json, toko      # menyalin dulu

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

| Yang terjadi                                                       | Yang dikirim API                                                                             |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Senin, tunai 47.300, kas menerima 47.000                           | `total` 47300, `cash_rounding` −300                                                          |
| Senin, kue 550.000. DP QRIS 200.000, sisanya tunai Kamis           | Senin `is_sale` `false`, `deposit_paid` 200000. Kamis `sale_total` 550000, `sale_date` Kamis |
| Selasa, QRIS 110.000, PPN 11% sudah termasuk                       | `tax_amount` 10901, `tax_added` 0                                                            |
| Selasa, tunai 24.200, dibatalkan Rabu                              | Selasa `sale_total` 24200. Rabu datang lagi: `is_sale` `false`, `sale_total` 0               |
| Selasa, tunai 33.000 tanpa internet, sampai Kamis                  | `sale_date` Selasa, `synced_at` Kamis                                                        |
| Selasa, DP QRIS 100.000, pesanannya dibatalkan Jumat, DP ditahan   | `is_sale` `false`, `deposit_paid` 100000, DP tetap di `payments`                             |
| Rabu, GoFood 120.000, komisi 24.000                                | `method` `OJOL`, `ojol.fee` 24000                                                            |
| Rabu, dua pesanan meja dibayar dengan satu QRIS 110.000            | Masing-masing 44000 dan 66000, `bill_number` sama, `fee` sudah dibagi                        |
| Jumat, online 150.000 + kurir 18.000, pembeli membayar biaya 4.000 | `total` 172000, `sale_total` 168000, `buyer_fee` 4000                                        |
| Jumat, 1,25 kg à 160.000 + PB1                                     | `qty` 1.25, `unit` `kg`, `line_total` 200000, `sale_total` 220000                            |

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

Semuanya hanya dari pesanan dengan `is_sale` `true`, menurut `sale_date`. Baris dengan `unit_cost` `null` dijual sebelum harga modalnya diisi; Laba-rugi memperkirakannya dari harga modal sekarang dan menyebutnya di `cost_of_goods_estimated`. Biaya toko dan barang terbuang hanya ada di [laporan laba-rugi](/merchant/laporan).

Satu angka memang berbeda: **Menurut metode**. Untuk pesanan dengan DP, Laporan menaruh seluruh nilainya di metode pelunasan. API menyebut tiap pembayaran di metodenya sendiri.

Hanya perlu angkanya? Ambil langsung dari [Laporan](/merchant/laporan).

## Yang tidak ada di API

Penarikan Saldo, pengeluaran per transaksi, kas masuk dan keluar, selisih shift, dan transfer antar-outlet. Catat penarikan dari layar Saldo.
