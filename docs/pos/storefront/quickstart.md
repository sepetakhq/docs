---
title: Mulai cepat
description: Ambil katalog toko dengan satu fetch, dikunci ke satu versi API.
sidebar_position: 3
---

# Mulai cepat

```js
const BASE = 'https://bakery.sepetak.com/api/v1'; // toko contoh kami; ganti dengan toko Anda

const res = await fetch(`${BASE}/products?limit=12`, {
  headers: {'X-API-Version': '2026-10-20'},
  credentials: 'omit',
});
if (!res.ok) throw new Error((await res.json()).error.message);

const {products} = await res.json();
for (const p of products) console.log(p.name, p.price);
```

Kode ini langsung jalan di Node.js. Dari halaman web, domainnya harus [terpasang di toko](/pos/storefront/access).

Isi `X-API-Version` dengan tanggal versi yang Anda pakai saat menulis kodenya. Bentuk jawabannya lalu tidak berubah. Tanpa header itu, Anda mendapat versi pertama, `2026-09-05` ([Versi](/pos/storefront/versions)).

## Yang ditampilkan toko

`GET /storefront/config` cukup dipanggil sekali per halaman: nama dan warna toko, menu, kurir, dan cara bayar. `GET /storefront/home` memberi isi halaman depan, sudah lengkap dengan produknya.

## Daftar produk

`GET /products` menerima:

| Parameter         | Isi                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------- |
| `limit`, `offset` | Bawaannya 24, paling banyak 60                                                        |
| `sort`            | `featured` (bawaan), `priceAsc`, `priceDesc`, atau `nameAsc`. Yang lain dijawab `400` |
| `cat`, `tag`, `q` | Menyaring menurut kategori, tag, atau kata                                            |
| `on_sale=1`       | Hanya yang sedang didiskon                                                            |

Jawabannya tidak menyebut jumlah seluruh produk. Halaman yang isinya kurang dari `limit` adalah yang terakhir. Urutan harga dan `on_sale` hanya melihat 500 produk pertama.

## Gambar

Pakai `image` untuk `src` dan `image_srcset` untuk `srcset`. Keduanya bisa kosong kalau produknya belum punya foto: tampilkan gambar pengganti.

## Hitung mundur promo

Waktu berakhirnya ada di `sections[].campaign.ends_at` dari `GET /storefront/home`. Jam di HP pembeli bisa salah: betulkan dengan `server_time` di jawaban yang sama. Jam itu dibulatkan ke menit, jadi cukup untuk menemukan jam HP yang meleset jauh.

Berikutnya: [Produk](/pos/storefront/products).
