---
title: Ubah harga dan produk
description: Kirim harga untuk 100 barang sekaligus, buat dan ubah produk, dan pasang foto dari server Anda.
sidebar_position: 21
---

# Ubah harga dan produk

Perlu izin **Harga & produk**. Produk dengan varian: kode, harga, dan modalnya ada di varian.

## Produk baru

`POST /shops/{shop}/products` membuat satu produk.

```sh title="produk-baru.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{
    "name": "Kopi Susu Gula Aren",
    "status": "published",
    "category": "Kopi",
    "weight_grams": 350,
    "options": [{"name": "Ukuran", "values": ["Regular", "Large"]}],
    "variants": [
      {"options": {"Ukuran": "Regular"}, "sku": "KSG-R", "price": 18000},
      {"options": {"Ukuran": "Large"}, "sku": "KSG-L", "price": 23000}
    ]
  }'
```

- Tanpa varian, tulis `sku` dan `price` langsung di produknya dan hilangkan `options` dan `variants`.
- Tanpa `status`, produk menjadi `draft` dan belum dijual.
- `category` memakai nama. Kategorinya dibuat kalau belum ada. Sudah punya `key`-nya? Pakai `category_key`.
- Stok mulai dari 0. Toko diingatkan saat tersisa 12; ganti dengan `min_stock`, `0` berarti hanya saat habis.
- Dijual per kg, liter, atau meter? Kelipatannya mulai dari 0,1. Untuk menjual 1,25 kg, kirim `"qty_step": 0.25`. `qty_min` adalah jumlah paling sedikit. Isi juga `min_stock`, karena bawaannya hanya 0,012.

**`sku` wajib, karena itu yang membuat pengulangan aman.** Jawaban hilang di jalan? Kirim lagi. Kalau yang pertama ternyata berhasil, jawabannya `409 sku_taken` dengan `details.product_id`: itulah produk Anda. Kalau `details.archived` bernilai `true`, kodenya ada di produk yang diarsipkan. Aktifkan lagi dengan `{"archived": false}`, jangan buat yang kedua.

Ribuan produk sekaligus? Impor Excel di backoffice lebih cepat.

## Harga

`POST /shops/{shop}/prices` menerima paling banyak 100 barang per panggilan, menurut `sku` atau ID kami. Semua tersimpan, atau tidak sama sekali.

```sh title="harga.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/prices" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"lines": [
        {"sku": "KSG-R", "price": 19000},
        {"sku": "KSG-L", "price": 24000, "cost": 9000}
      ]}'
```

- `price` adalah harga sebelum promosi, dan berlaku saat itu juga di toko online dan Kasir.
- `cost` perlu izin **Harga modal & resep**. Field yang tidak dikirim tidak berubah.
- Satu baris salah? Tidak ada yang tersimpan. `details.lines` menyebut baris dan sebabnya ([Kesalahan](/pos/integration/errors)).
- Mengirim ulang isi yang sama tidak mengubah apa pun.
- Harga yang tampak salah ketik ditanyakan dulu, sama seperti di backoffice: jadi Rp 0, di bawah Rp 100, turun ke seperlima atau kurang, atau naik lima kali lipat atau lebih. Jawabannya `409 confirm_needed`, dan belum ada yang tersimpan. `details.items` berisi setiap pertanyaannya. Kalau harganya memang benar, kirim isi yang sama dengan `"confirm": true`. Ini juga berlaku untuk produk baru dan **Ubah produk**.

Pemilik toko bisa melihat harga lama dan baru di backoffice, dan mendapat email kalau lebih dari 20 barang berubah.

## Ubah produk

`PATCH /shops/{shop}/products/{id}` mengubah hanya field yang Anda kirim dan menjawab produk utuh.

```sh title="ubah-produk.sh"
curl -s -X PATCH "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products/$SEPETAK_PRODUCT" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"description": "Espresso, susu segar, dan gula aren."}'
```

- `null` hanya untuk mengosongkan field yang memang boleh kosong, seperti `description`. Di field lain ditolak, jadi hilangkan yang tidak berubah.
- Jangan mengirim balik seluruh produk yang Anda baca: field seperti `images` dan `created_at` ditolak.
- Tidak ada hapus produk. `{"archived": true}` menyimpannya, `false` mengembalikannya.
- Varian ditambah dan dihapus [lewat alamatnya sendiri](/pos/integration/variants). Harga varian lewat `POST /shops/{shop}/prices`.

Varian yang belum punya kode diisi satu per satu lewat `PATCH /shops/{shop}/products/{id}/variants/{variant}`. `weight_grams` juga bisa:

```sh title="kode-varian.sh"
curl -s -X PATCH "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products/$SEPETAK_PRODUCT/variants/$SEPETAK_VARIANT" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"sku": "KSG-R"}'
```

## Foto

Fotonya sudah ada di internet? Kirim alamatnya ke `POST /shops/{shop}/products/{id}/images`. Kami mengambilnya sekali dan menyimpan salinannya:

```json
{"url": "https://toko-anda.example/foto/kopi.jpg", "alt": "Kopi susu gula aren dalam gelas"}
```

Alamatnya harus `https`, terbuka untuk umum, dan langsung ke berkasnya. Link berbagi Google Drive atau Dropbox membuka halaman web, jadi dijawab `400 image_url_refused`. Kirim satu per satu: tiap foto bisa memakan 12 detik, dan paling banyak 120 per jam. Server kami mengambil dua foto sekaligus untuk semua toko, jadi `429` bisa datang walau Anda baru mengirim satu. Tunggu selama `Retry-After`, lalu kirim lagi.

### Mengunggah berkas

Tiga langkah: minta alamat unggah (`POST /shops/{shop}/image-uploads`), kirim berkasnya, lalu pasang ke produk. Contoh ini memakai `jq` untuk membaca jawabannya.

```sh title="foto.sh"
API="https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP"
KUNCI="Authorization: Bearer $SEPETAK_KEY"

unggah=$(curl -s "$API/image-uploads" -H "$KUNCI" -d '{"content_type": "image/jpeg"}')

curl -sf --upload-file kopi.jpg -H 'Content-Type: image/jpeg' "$(echo "$unggah" | jq -r .url)"

curl -s "$API/products/$SEPETAK_PRODUCT/images" -H "$KUNCI" \
  -d "{\"upload_id\": $(echo "$unggah" | jq .upload_id), \"alt\": \"Kopi susu gula aren dalam gelas\"}"
```

- JPEG, PNG, atau WebP, paling besar 10 MB. Foto pertama menjadi sampul.
- Langkah kedua tidak memakai kunci API. Pakai `url` dan `headers` apa adanya.
- `status` `processing` berarti fotonya sudah tampil dan ukuran kecilnya sedang dibuat. `refused` berarti berkasnya tidak bisa dipakai; `reason` menyebut sebabnya.
- `sizes` berisi ukuran kecilnya, siap pakai, setelah `status` `ready`.
- Urutan: `PUT /shops/{shop}/products/{id}/images/order` dengan semua ID fotonya; `details.missing` menyebut yang tertinggal. Hapus: `DELETE /shops/{shop}/products/{id}/images/{image}`.
