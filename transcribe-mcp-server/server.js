#!/usr/bin/env node
// vocce media MCP server — talks to vocce's hosted backend.
// Tools: transcribe, summarize, generate_notes, generate_flashcards,
//        ask_document, compress_pdf. No API key required.
//
//   npm install
//   node server.js
//
// Add to an MCP client (e.g. Claude):
//   { "mcpServers": { "vocce": { "command": "node", "args": ["/path/to/server.js"] } } }
//
// Env overrides: VOCCE_API_BASE (default https://api.vocce.io/api/v1)
//                VOCCE_EDGE_BASE (default https://vocce.io/api)

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const API = (process.env.VOCCE_API_BASE || "https://api.vocce.io/api/v1").replace(/\/$/, "");
const EDGE = (process.env.VOCCE_EDGE_BASE || "https://vocce.io/api").replace(/\/$/, "");
// Explicit UA — Cloudflare rejects generic client UAs (403/1010); any real UA passes.
const UA = "vocce-mcp/1.1";

async function createTask(path, filePath, fields = {}) {
  const fd = new FormData();
  fd.append("file", new Blob([readFileSync(filePath)]), basename(filePath));
  for (const [k, v] of Object.entries(fields)) if (v != null && v !== "") fd.append(k, v);
  const res = await fetch(`${API}${path}`, { method: "POST", body: fd, headers: { "User-Agent": UA } });
  const created = await res.json().catch(() => ({}));
  if (!res.ok || !created.task_id) throw new Error(created.detail || `create failed: HTTP ${res.status}`);
  return created.task_id;
}

async function waitTask(family, taskId) {
  for (let i = 0; i < 160; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    const s = await (await fetch(`${API}/${family}/tasks/${taskId}`, { headers: { "User-Agent": UA } })).json();
    if (s.status === "completed" || s.status === "done") return s;
    if (s.status === "failed") throw new Error(s.error || `${family} task failed`);
  }
  throw new Error("timed out waiting for task");
}

async function transcribe(filePath, language) {
  const tid = await createTask("/transcribe", filePath, { language: language && language !== "auto" ? language : "" });
  return (await waitTask("transcribe", tid)).result || {};
}

// text 或 file_path 二选一;文本文件直读,媒体文件先转写
async function resolveText({ text, file_path }) {
  if (text && String(text).trim()) return String(text);
  if (!file_path) throw new Error("provide either `text` or `file_path`");
  if (/\.(txt|md|srt|vtt)$/i.test(file_path)) return readFileSync(file_path, "utf8");
  const r = await transcribe(file_path);
  if (!r.text) throw new Error("transcription produced no text");
  return r.text;
}

async function edge(fn, body) {
  const res = await fetch(`${EDGE}/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
  return j;
}

const asText = (o) => ({ content: [{ type: "text", text: typeof o === "string" ? o : JSON.stringify(o, null, 2) }] });
const SOURCE_ARGS = {
  file_path: z.string().optional().describe("Absolute path to a local file. Media (mp3/mp4/wav/mov, ≤50MB) is transcribed first; .txt/.md/.srt/.vtt are read directly."),
  text: z.string().optional().describe("Raw text content — alternative to file_path."),
};
// Directory review requires readOnlyHint/destructiveHint: these tools upload + read
// only and change nothing locally (compress_pdf is the exception — it writes a file).
const RO = { readOnlyHint: true, openWorldHint: true };

const server = new McpServer({ name: "vocce-media", version: "1.1.0" });

server.registerTool(
  "transcribe",
  {
    title: "Transcribe audio/video",
    description: "Transcribe a local audio or video file to text and subtitles using vocce's hosted Whisper large-v3. Returns plain text, SRT, and VTT.",
    inputSchema: {
      file_path: z.string().describe("Absolute path to a local audio/video file (mp3, wav, m4a, mp4, mov, …). Up to 50MB."),
      language: z.string().optional().describe("ISO code like 'en', 'zh', 'ja'. Omit or 'auto' to auto-detect."),
    },
    annotations: RO,
  },
  async ({ file_path, language }) => {
    const r = await transcribe(file_path, language);
    return asText({ text: r.text || "", srt: r.srt || "", vtt: r.vtt || "", language: r.language || null });
  }
);

server.registerTool(
  "summarize",
  {
    title: "Summarize recording or text",
    description: "Summarize a recording or text into meeting minutes, lecture notes, a to-do list, or chapters.",
    inputSchema: { ...SOURCE_ARGS, template: z.enum(["meeting", "class", "todos", "chapters"]).optional().describe("Summary shape (default meeting).") },
    annotations: RO,
  },
  async (a) => asText((await edge("summarize", { text: await resolveText(a), template: a.template || "meeting" })).summary)
);

server.registerTool(
  "generate_notes",
  {
    title: "Generate study notes",
    description: "Turn a recording or text into structured study notes (markdown). Styles: outline, cornell, key-points.",
    inputSchema: { ...SOURCE_ARGS, style: z.enum(["outline", "cornell", "key-points"]).optional().describe("Note format (default outline).") },
    annotations: RO,
  },
  async (a) => asText((await edge("notes", { text: await resolveText(a), style: a.style || "outline" })).notes)
);

server.registerTool(
  "generate_flashcards",
  {
    title: "Generate flashcards",
    description: "Generate study flashcards (question/answer pairs) from a recording or text. Every card is grounded in the source.",
    inputSchema: { ...SOURCE_ARGS, count: z.number().int().min(5).max(20).optional().describe("How many cards (default 10).") },
    annotations: RO,
  },
  async (a) => asText((await edge("flashcards", { text: await resolveText(a), count: String(a.count || 10) })).cards)
);

server.registerTool(
  "ask_document",
  {
    title: "Ask about a document",
    description: "Ask a question about a recording or document. Answers only from the source, with verbatim citations; says so if the answer isn't in the file.",
    inputSchema: { ...SOURCE_ARGS, question: z.string().describe("The question to ask about the content.") },
    annotations: RO,
  },
  async (a) => {
    const r = await edge("chat-qa", { text: await resolveText(a), question: a.question });
    return asText({ answer: r.answer, citations: r.citations || [] });
  }
);

server.registerTool(
  "compress_pdf",
  {
    title: "Compress a PDF",
    description: "Compress a local PDF file (images re-encoded, text stays crisp). Levels: light, balanced, strong. Writes the result next to the input (or to output_path) and returns both sizes.",
    inputSchema: {
      file_path: z.string().describe("Absolute path to a local .pdf file (≤50MB)."),
      level: z.enum(["light", "balanced", "strong"]).optional().describe("Compression level (default balanced)."),
      output_path: z.string().optional().describe("Where to write the compressed PDF. Default: <input>-compressed.pdf"),
    },
    // Writes a new local file (never touches the input) — not read-only, not destructive.
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  },
  async ({ file_path, level, output_path }) => {
    const tid = await createTask("/pdf/compress", file_path, { level: level || "balanced" });
    const s = await waitTask("media", tid);
    const buf = Buffer.from(await (await fetch(API.replace(/\/api\/v1$/, "") + s.download, { headers: { "User-Agent": UA } })).arrayBuffer());
    const out = output_path || join(dirname(file_path), basename(file_path).replace(/\.pdf$/i, "") + "-compressed.pdf");
    writeFileSync(out, buf);
    const inSize = statSync(file_path).size;
    return asText({ output_path: out, input_bytes: inSize, output_bytes: buf.length, saved_percent: Math.round((1 - buf.length / inSize) * 100) });
  }
);

await server.connect(new StdioServerTransport());
