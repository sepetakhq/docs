---
title: Hubungkan asisten
description: Pasang Sepetak di Claude, ChatGPT, Claude Code, Cursor, VS Code, dan aplikasi lain, dalam beberapa menit.
sidebar_position: 2
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Hubungkan asisten

Pilih aplikasi yang Anda pakai. Alamatnya selalu sama: `https://mcp.sepetak.com/mcp`.

## Minta AI yang memasangkan

Memakai Claude Code, Cursor, atau VS Code? Salin prompt ini:

<CopyPrompt text="Read https://docs.sepetak.com/id/pos/ai/connect.md and connect the Sepetak MCP server to this app. Tell me where to make the key in Sepetak, and let me put it in the settings file or terminal myself; do not ask me to paste it in this chat. Then call list_shops to check that it works." />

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

Berikutnya: [Daftar alat](/pos/ai/tools), atau [Foto dan banyak produk](/pos/ai/products).
