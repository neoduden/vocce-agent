#!/usr/bin/env bash
# Build vocce-transcribe.mcpb — MCP Bundle (one-click install for Claude Desktop;
# also Smithery's stdio release format). Output lands next to this script.
set -e
cd "$(dirname "$0")"
rm -rf build vocce-transcribe.mcpb
mkdir -p build/server
cp ../transcribe-mcp-server/server.js build/server/
cp ../transcribe-mcp-server/package.json ../LICENSE build/
cp manifest.json build/
cp BUNDLE_README.md build/README.md
cd build
npm install --omit=dev --silent
npx -y @anthropic-ai/mcpb@latest validate manifest.json
npx -y @anthropic-ai/mcpb@latest pack . ../vocce-transcribe.mcpb
