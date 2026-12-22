---
title: Connect an assistant
description: Set up Sepetak in Claude, ChatGPT, Claude Code, Cursor, VS Code and other apps, in a few minutes.
sidebar_position: 2
---

import CopyPrompt from '@site/src/components/CopyPrompt';

# Connect an assistant

Choose the app you use. The address is always the same: `https://mcp.sepetak.com/mcp`.

## Ask an AI to set it up

Using Claude Code, Cursor or VS Code? Copy this prompt:

<CopyPrompt text="Read https://docs.sepetak.com/en/pos/ai/connect.md and connect the Sepetak MCP server to this app. Tell me where to make the key in Sepetak, and let me put it in the settings file or terminal myself; do not ask me to paste it in this chat. Then call list_shops to check that it works." />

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

Next: [Tools](/pos/ai/tools), or [Photos and many products](/pos/ai/products).
