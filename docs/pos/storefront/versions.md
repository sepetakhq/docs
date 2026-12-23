---
title: Versi
description: Tiap versi adalah tanggal. Versi lama tetap dilayani, dan X-API-Version memilih salah satunya.
sidebar_position: 11
---

# Versi

Tiap versi adalah tanggal, dan versi lama tetap dilayani. Pilih dengan header:

```text
X-API-Version: 2026-10-20
```

- Tanpa header, Anda mendapat versi pertama, `2026-09-05`.
- Dalam satu versi, field tidak dihapus dan tidak berganti nama atau jenis. Field baru bisa muncul; abaikan yang tidak Anda kenal.
- Perubahan bentuk selalu mendapat tanggal baru.
- Tanggal yang tidak ada, juga `latest`, dijawab `400 unsupported_api_version`.
- Versi yang akan dihentikan membawa header `Deprecation` dan `Sunset`. Hari ini tidak ada.

Satu pengecualian: sejak 2026-09-09, `POST /checkout/draft` mewajibkan `phone` di semua versi. Tanpa itu jawabannya `400 bad_request`.

- [Riwayat perubahan](/pos/storefront/changelog): isi tiap versi
- [Referensi](/pos/storefront/api): versi terbaru terbuka lebih dulu; yang lama dipilih di sana
- Spesifikasi satu versi: `https://sepetak.com/openapi.json?version=2026-10-20`
