---
title: AI assistant (MCP)
description: Connect Claude, ChatGPT or another assistant to your shop, then ask questions or give instructions in plain sentences.
slug: /mcp
sidebar_position: 1
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# AI assistant (MCP)

Connect an AI assistant to a shop, then ask questions or give instructions in plain sentences: "how much did we sell yesterday?", "raise all coffee prices by 5%", "which items are almost out of stock?".

- **Address:** `https://mcp.sepetak.com/mcp`
- **Plan:** all, at no extra cost
- **Sign-in:** with a Sepetak account in Claude and ChatGPT, or with a key in other apps

Connecting an ERP or your own program? That is the [Merchant API](/merchant).

## Ask an AI to set it up

Using Claude Code, Cursor or VS Code? Copy this prompt:

<CopyPrompt text="Read https://docs.sepetak.com/en/mcp.md and connect the Sepetak MCP server to this app. Tell me where to make the key in Sepetak, and let me put it in the settings file or terminal myself; do not ask me to paste it in this chat. Then call list_shops to check that it works." />

## Claude and ChatGPT

1. Open the connector settings in Claude or ChatGPT, then add a new connector with the address above.
2. You are taken to sepetak.com. Sign in with your account.
3. Tick the shops, and choose **Baca saja** (Read only) or **Baca & ubah** (Read & change) for each one.
4. Try asking: "Which shops are connected?"

**ChatGPT does not see a new tool?** Tap **Refresh** on the connector, then start a new chat. Claude updates by itself within about six hours.

## Claude Code, Cursor, VS Code and others

Create a key in **Akun › Asisten AI Anda › Buat kunci asisten AI** (Account › Your AI assistants › Create an AI assistant key). Choose the shops, their access and how long the key is valid. The key starts with `spk_` and is shown only once.

Claude Code:

```sh
claude mcp add --transport http sepetak https://mcp.sepetak.com/mcp --header "Authorization: Bearer spk_..."
```

Cursor, in `~/.cursor/mcp.json`:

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

VS Code, in `.vscode/mcp.json`:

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

Other apps work too, as long as they support remote MCP servers (Streamable HTTP).

## What an assistant cannot do

An assistant can never touch:

- **Money:** Saldo (the balance held by Sepetak) and withdrawals (view only), bank accounts, payment methods, and confirming payments
- **Account:** staff, PINs, devices, domains and the plan
- **Work in the shop:** selling in the Kasir (the till app), shifts and the cash drawer, the kitchen, tables, stock counts, and voiding sales
- **Deleting customer data**

## Managing and revoking

- Everything that is connected is in **Akun › Asisten AI Anda**. Change its shops or revoke it at any time.
- The shop owner sees every key and connection that opens their shop, including those of staff, and can tap **Cabut dari toko ini** (Remove from this shop).
- Changing your password stops all your keys and connections. Connect again afterwards.
- Leaving a shop also takes it out of your keys.
- Every change is recorded in the shop's history, with the key that made it.

Next: [Tools](/mcp/alat), or [Photos and many products](/mcp/produk).
