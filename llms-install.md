# Installing the vocce MCP server (for AI agents)

This guide is for AI agents (Cline, Claude, etc.) installing the vocce media MCP server autonomously.

## Requirements

- Node.js >= 18 (`node --version`)
- No API key, no signup, no local model download.

## Install (MCP client configuration)

Add this entry to the user's MCP settings file (e.g. `cline_mcp_settings.json` for Cline, `claude_desktop_config.json` for Claude Desktop):

```json
{
  "mcpServers": {
    "vocce": {
      "command": "npx",
      "args": ["-y", "vocce-transcribe-mcp"]
    }
  }
}
```

That is the complete installation. `npx` downloads the published npm package (`vocce-transcribe-mcp`) on first run; nothing else needs to be built, cloned, or configured.

## Verify

After restarting the MCP client, the server `vocce-media` exposes 6 tools:
`transcribe`, `summarize`, `generate_notes`, `generate_flashcards`, `ask_document`, `compress_pdf`.

Quick test: ask the agent to transcribe a local audio file, e.g. "Transcribe ~/Downloads/meeting.mp3".
A successful call returns JSON with `text`, `srt`, `vtt`, and `language`.

## Optional configuration (environment variables)

| Env var | Default | Purpose |
|---|---|---|
| `VOCCE_API_BASE` | `https://api.vocce.io/api/v1` | Override the transcription backend |
| `VOCCE_EDGE_BASE` | `https://vocce.io/api` | Override the summaries/notes/Q&A endpoint |

Defaults point at vocce's hosted service and work out of the box.

## Troubleshooting

- `npx: command not found` → install Node.js 18+ first.
- File too large errors → media files are limited to 50 MB.
- Network errors → the server needs outbound HTTPS to `api.vocce.io` and `vocce.io`.
