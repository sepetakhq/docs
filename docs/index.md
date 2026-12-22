---
title: Sepetak Docs
description: Tiga cara menghubungkan program ke toko Sepetak. Mulai di sini untuk memilih yang tepat.
slug: /
sidebar_position: 1
hide_table_of_contents: true
---

# Hubungkan program Anda ke Sepetak

Ada tiga pintu. Pilih menurut yang ingin Anda buat.

<div className="cards">
<div className="pick">

## [API toko](/merchant)

Menghubungkan ERP, akuntansi, gudang, atau bot pesanan ke toko.

- Dari server ke server
- Kunci `sak_…` dari pemilik toko
- Mulai paket Mula

[Panggilan pertama →](/merchant/mulai)

</div>
<div className="pick">

## [Storefront API](/storefront)

Membuat situs belanja sendiri untuk pembeli, dari katalog sampai checkout.

- Dari server atau halaman web
- Tanpa kunci
- Semua paket

[Mulai cepat →](/guide/quickstart)

</div>
<div className="pick">

## [Asisten AI (MCP)](/mcp)

Bertanya atau memberi perintah ke toko lewat Claude, ChatGPT, atau asisten lain.

- Masuk dengan akun Sepetak, atau kunci `spk_…`
- Tidak perlu menulis program
- Semua paket

[Hubungkan asisten →](/mcp)

</div>
</div>

Kunci satu pintu tidak berlaku di pintu lain. Memakai lebih dari satu? Baca [Konvensi](/konvensi) dulu: jumlah barang ditulis berbeda di tiap pintu.

## Membangun dengan AI?

Beri asisten koding Anda alamat ini. Isinya daftar semua halaman, aturan yang wajib diikuti, dan spesifikasinya:

```text
https://docs.sepetak.com/llms.txt
```

Setiap halaman panduan juga ada sebagai Markdown: tambahkan `.md` di belakang alamatnya, atau ketuk **Salin halaman**. Prompt siap pakai ada di halaman pertama tiap API.
