---
title: Pengiriman
description: Ongkir tetap, ongkir otomatis menurut alamat, dan titik peta untuk GoSend dan GrabExpress.
sidebar_position: 5
---

# Pengiriman

Baca `commerce.shipping` dari `GET /storefront/config` lebih dulu.

| `mode` | Artinya                           | Yang dikirim ke checkout                         |
| ------ | --------------------------------- | ------------------------------------------------ |
| `flat` | Toko menentukan sendiri ongkirnya | `courier_code`, dari `commerce.couriers`         |
| `live` | Ongkir dihitung menurut alamat    | `shipping_quote_id`, dari `POST /shipping/rates` |

Di mode `flat` jangan panggil alamat `/shipping/*`; jawabannya `404`.

Kurir yang kami kenal membawa `logo_url`. Tampilkan logonya kalau ada, dan namanya kalau tidak.

## Ongkir otomatis

1. **Cari tempat.** `POST /shipping/destinations` dengan `q`, paling sedikit 3 huruf. Pembeli memilih dari `results`.
2. **Pastikan.** `POST /shipping/destinations/resolve` dengan `ref` pilihannya. Simpan `destination.ref` dari jawabannya. Tidak dilayani? Jawabannya `409 destination_unserved`, dan `details.alternatives` berisi tempat lain yang bisa ditawarkan.
3. **Hitung.** `POST /shipping/rates` dengan `destination_ref` dan isi keranjang.

```json
{
  "destination_ref": "…",
  "items": [{"product_id": "…", "variant_id": "…", "qty": 2}]
}
```

Produk bervarian wajib membawa `variant_id`. Tanpa itu barisnya tidak ikut dihitung, dan ongkirnya terlalu murah.

Tampilkan `options`. Tiap pilihan punya `courier_name`, `cost`, `etd`, dan `quote_id` untuk checkout.

`group` (sejak versi `2026-10-20`) membantu pembeli memilih jenis pengirimannya dulu, baru kurirnya: `instant`, `same_day`, `next_day`, `regular`, atau `cargo`.

**Hitung hanya saat tujuan atau isi keranjang berubah**, jangan tiap kali halaman digambar. Tiap hitungan baru memakai [kuota cek ongkir](/pos/storefront/limits#cek-ongkir) toko. Satu `quote_id` berlaku enam jam.

## GoSend dan GrabExpress

Keduanya menghitung dari titik peta, bukan nama tempat. Kalau `commerce.shipping.instant` bernilai `true` (sejak versi `2026-10-20`), minta titiknya:

1. Tampilkan peta, atau tombol "Pakai lokasi saya". `GET /map/place?ref=…` memberi titik tengah tempat yang dipilih (`ref` dari `destination.ref`). Buka peta di sana, lalu minta pembeli menggeser pinnya. Dijawab `404`? Buka peta di kota pembeli saja.
2. Kirim titiknya di `/shipping/rates`, bersama `destination_ref`:

```json
{
  "destination_ref": "…",
  "destination_point": {"lat": -6.2607, "lng": 106.8137},
  "items": [{"product_id": "…", "variant_id": "…", "qty": 2}]
}
```

- Tanpa titik, kurir lain tetap muncul dan GoSend/Grab tidak ditampilkan.
- Toko hanya memakai GoSend/Grab? Tanpa titik jawabannya `409 location_needed`. Minta lokasinya, lalu hitung lagi.
- Titiknya tersimpan di `quote_id`, jadi tidak perlu dikirim lagi saat checkout.
- Titik di luar Indonesia ditolak dengan `400 bad_request`.

Berikutnya: [Checkout](/pos/storefront/checkout).
