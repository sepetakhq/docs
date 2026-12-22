---
title: Promosi dan voucher
description: Buat promosi dan kode voucher dari sistem Anda, periksa kodenya di keranjang, dan hentikan saat selesai.
sidebar_position: 42
---

# Promosi dan voucher

Mengubah perlu izin **Promo & poin**. Voucher adalah promosi yang punya `code`.

```sh title="voucher-baru.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/promotions" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -H "Idempotency-Key: kampanye-hemat20" \
  -d '{
    "name": "Hemat akhir bulan",
    "discount_on": "order",
    "percent": 20,
    "max_discount": 25000,
    "min_subtotal": 50000,
    "code": "HEMAT20",
    "max_uses": 200
  }'
```

- `discount_on` menyebut yang didiskon: `products`, `order`, atau `shipping`. Isi `percent` atau `amount`, jangan keduanya.
- `POST /shops/{shop}/promotions` membuat satu promosi. Tanpa `starts_at`, promosinya **langsung berjalan**. Mau diperiksa orang dulu? Kirim `"enabled": false`.
- Hanya untuk barang tertentu? Isi `product_ids` atau `category_keys` dengan `discount_on` `products`. Voucher tidak bisa memakai `products`.
- Masa berlakunya dihitung dari sekarang, misalnya seminggu? Hitung `ends_at` sekali dan simpan. Dihitung lagi saat mengulang, isinya berubah dan dijawab `422 idempotency_key_reused`.
- Ada barang yang jadi Rp 0? `409 confirm_needed`, dan belum ada yang tersimpan. Tunjukkan `details.items` ke orang toko sebelum mengirim `"confirm": true`.

## Kode voucher di pesanan

[Hitung dulu](/pos/integration/create-order) dengan `voucher_code`. Kode yang tidak berlaku tidak menggagalkan hitungan: `voucher.applied` bernilai `false`, dan `voucher.message` bisa langsung ditampilkan.

```sh title="cek-voucher.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/orders/quote" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d "{
    \"pay_by\": \"at_pickup\",
    \"voucher_code\": \"HEMAT20\",
    \"lines\": [{\"product_id\": \"$SEPETAK_PRODUCT\", \"variant_id\": \"$SEPETAK_VARIANT\", \"qty\": 3}]
  }"
```

Pesanan dengan kode yang tidak berlaku ditolak, `409 voucher_refused`. Beri tahu pembeli, lalu kirim tanpa kodenya.

- Pesanan lewat API dihitung seperti di Kasir. Promosi dengan `sell_on` `online` tidak berlaku.
- Begitu juga setiap voucher dengan `max_uses_per_customer`, karena belum ada yang membuktikan siapa pembelinya.
- Program Anda punya jatah 500 kode salah per jam per toko, terpisah dari tamu yang memesan di meja. Lewat itu, semua kode yang salah maupun benar dijawab tidak berlaku sampai jatahnya kembali.

## Mengubah dan menghentikan

`PATCH /shops/{shop}/promotions/{id}` mengubah hanya field yang dikirim. Mau mengakhiri voucher untuk seterusnya? Kirim `ends_at` waktu sekarang: pembeli diberi tahu kodenya sudah berakhir.

| Kirim                | Yang terjadi                                                            |
| -------------------- | ----------------------------------------------------------------------- |
| `{"enabled": false}` | Berhenti sementara                                                      |
| `{"archived": true}` | Disimpan. Tidak ada yang menghapus promosi; kodenya tetap terpakai      |
| `{"ends_at": "…"}`   | Berakhir di waktu itu. Pesanan yang sudah dibuat tetap memakai harganya |

## Membaca

`GET /shops/{shop}/promotions` memuat semuanya, juga yang diarsipkan, dengan [cursor](/pos/integration/sales). Promosi mulai dan berakhir menurut jam, tanpa kabar perubahan. Perlu harga saat ini? Baca `GET /shops/{shop}/menu`.

`GET /shops/{shop}/promotions/{id}` menambah `uses`, berapa pesanan yang memakainya. `code` berisi `null` tanpa izin **Promo & poin**, karena kode yang belum dipakai sama dengan uang. Begitu juga `voucher_code` di pesanan.

**Paling banyak 200 promosi dan voucher yang belum diarsipkan.** Jangan membuat satu voucher untuk tiap pembeli. Pakai satu kode dengan `max_uses` dan `max_uses_per_customer` 1 untuk toko online.
