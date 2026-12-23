---
title: Akses
description: API Toko Online tanpa kunci. Server boleh memanggil semuanya; halaman web harus berjalan di domain yang terpasang di toko.
sidebar_position: 2
---

# Akses

Tidak ada kunci. Toko dikenali dari alamat yang Anda panggil.

| Dari        | Aturannya                                                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server      | Terbuka untuk semua alamat. Jangan teruskan header `Origin` dari browser. Semua panggilannya dihitung sebagai satu pengunjung ([Batas](/pos/storefront/limits)). |
| Halaman web | Domain halamannya harus terpasang di toko itu.                                                                                                                   |

## Pasang domain

Pemilik toko memasang domain situs Anda di **Pengaturan › Domain & API › Domain**. Mula, Tumbuh, dan Skala sudah termasuk domain sendiri. Di Gratis, beli dulu tambahan **Domain sendiri**, satu untuk tiap nama domain.

Yang dicocokkan hanya nama domainnya. `http` atau `https` dan nomor port tidak berpengaruh.

## Saat mengembangkan di komputer sendiri

`localhost` dan alamat IP tidak bisa dipasang, dan ditolak kalau memanggil langsung. Lewatkan panggilannya ke proxy di server pengembangan Anda, dan buang header `Origin`. Dengan Vite:

```js title="vite.config.js"
export default {
  server: {
    proxy: {
      '/api': {
        target: 'https://bakery.sepetak.com', // toko contoh kami; ganti dengan toko Anda
        changeOrigin: true,
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
};
```

## Memanggil dari halaman web

- Pakai `credentials: 'omit'` di setiap panggilan. Browser menolak panggilan yang meminta cookie dari domain lain. Karena itu `otp_required` selalu `true` ([Checkout](/pos/storefront/checkout)).
- Header yang boleh dikirim selain `Content-Type`: `X-API-Version`, `Idempotency-Key`, dan `X-Request-ID`. Header lain membuat browser menolak panggilannya, jadi matikan header pelacak seperti `traceparent`, `baggage`, dan `sentry-trace`.
- Header yang bisa dibaca dari jawaban: `X-Request-ID`, `Retry-After`, `Idempotent-Replay`, `X-API-Version`, `Deprecation`, dan `Sunset`. `Date` tidak bisa.

## Yang terlihat saat ditolak

| Domain halamannya                             | Jawabannya                                                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Terpasang di toko Sepetak lain                | `403 forbidden`, dan halaman Anda bisa membacanya.                                                      |
| Tidak terpasang di toko mana pun, `localhost` | Browser melaporkan kesalahan CORS atau jaringan, tanpa isi. Pasang domainnya, atau pakai proxy di atas. |
