# vocce media MCP server — stdio transport, talks to vocce's hosted backend.
# Built for the Docker MCP Catalog. No API key required.
FROM node:20-alpine
WORKDIR /app
COPY transcribe-mcp-server/package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY transcribe-mcp-server/server.js ./
# Local media files must be mounted (e.g. -v $HOME/Downloads:/data) and
# referenced as /data/<file> in tool calls.
CMD ["node", "server.js"]
