---
title: Asisten AI (MCP)
description: Hubungkan Claude, ChatGPT, atau asisten lain ke toko Anda, lalu bertanya atau memberi perintah dengan kalimat biasa.
slug: /mcp
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Asisten AI (MCP)

Hubungkan asisten AI ke toko, lalu bertanya atau memberi perintah dengan kalimat biasa: "berapa penjualan kemarin?", "naikkan harga semua kopi 5%", "barang apa yang hampir habis?".

- **Alamat:** `https://mcp.sepetak.com/mcp`
- **Paket:** semua, tanpa biaya tambahan
- **Masuk:** dengan akun Sepetak di Claude dan ChatGPT, atau dengan kunci di aplikasi lain

Menghubungkan ERP atau program Anda sendiri? Itu [API toko](/merchant).

## Minta AI yang memasangkan

Memakai Claude Code, Cursor, atau VS Code? Salin prompt ini:

<CopyPrompt text="Read https://docs.sepetak.com/mcp.md and connect the Sepetak MCP server to this app. Tell me where to make the key in Sepetak, and let me put it in the settings file or terminal myself; do not ask me to paste it in this chat. Then call list_shops to check that it works." />

## Claude dan ChatGPT

1. Buka pengaturan konektor di Claude atau ChatGPT, lalu tambahkan konektor baru dengan alamat di atas.
2. Anda dibawa ke sepetak.com. Masuk dengan akun Anda.
3. Centang tokonya, dan pilih **Baca saja** atau **Baca & ubah** untuk masing-masing.
4. Coba tanyakan: "Toko apa saja yang terhubung?"

**ChatGPT tidak melihat alat baru?** Ketuk **Refresh** di konektornya, lalu mulai chat baru. Claude memperbaruinya sendiri dalam sekitar enam jam.

## Claude Code, Cursor, VS Code, dan lainnya

Buat kunci di **Akun › Asisten AI Anda › Buat kunci asisten AI**. Pilih toko, aksesnya, dan masa berlakunya. Kunci yang diawali `spk_` hanya tampil sekali.

Claude Code:

```sh
claude mcp add --transport http sepetak https://mcp.sepetak.com/mcp --header "Authorization: Bearer spk_..."
```

Cursor, di `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "sepetak": {
      "url": "https://mcp.sepetak.com/mcp",
      "headers": {"Authorization": "Bearer spk_..."}
    }
  }
}
```

VS Code, di `.vscode/mcp.json`:

```json
{
  "servers": {
    "sepetak": {
      "type": "http",
      "url": "https://mcp.sepetak.com/mcp",
      "headers": {"Authorization": "Bearer spk_..."}
    }
  }
}
```

Aplikasi lain juga bisa, asal mendukung server MCP jarak jauh (Streamable HTTP).

## Yang tidak bisa dilakukan asisten

Asisten tidak pernah bisa menyentuh:

- **Uang:** Saldo dan penarikan (hanya bisa dilihat), rekening, cara bayar, dan mengonfirmasi pembayaran
- **Akun:** staf, PIN, perangkat, domain, dan paket
- **Kerja di toko:** jualan di Kasir, shift dan laci kas, dapur, meja, hitung stok, dan membatalkan penjualan
- **Menghapus data pelanggan**

## Mengatur dan mencabut

- Semua yang terhubung ada di **Akun › Asisten AI Anda**. Ubah tokonya atau cabut kapan saja.
- Pemilik toko melihat semua kunci dan sambungan yang membuka tokonya, juga milik staf, dan bisa mengetuk **Cabut dari toko ini**.
- Mengganti kata sandi menghentikan semua kunci dan sambungan Anda. Hubungkan lagi setelahnya.
- Keluar dari sebuah toko juga mengeluarkannya dari kunci Anda.
- Setiap perubahan tercatat di riwayat toko, beserta kunci yang membuatnya.

Berikutnya: [Daftar alat](/mcp/alat), atau [Foto dan banyak produk](/mcp/produk).
