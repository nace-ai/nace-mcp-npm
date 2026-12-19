# Changelog

## Registry entry 1.0.6

- The registry entry points at nace-mcp 0.9.1 on PyPI, whose description and keywords lead with the tasks (CON-625).

## 0.1.4 (registry entry 1.0.5)

No change to what the launcher does; the version moves so npm and the registry show the new description.

- The npm description leads with the tasks: scanned PDFs and Office files to Markdown with OCR and tables, fields
  with citations, and text classification with calibrated probabilities, from Claude Code, Cursor or Codex.
- `package.json` adds the keywords `mcp-server`, `pdf-to-markdown`, `table-extraction`, `document-extraction`,
  `text-classification`, `llm-as-a-judge` and `content-moderation`.
- The registry entry's description reads "Classify text with calibrated probabilities; after sign-in, scanned PDFs
  to Markdown with OCR." It still points at nace-mcp 0.9.0 on PyPI.

## 0.1.3 (registry entry 1.0.4)

No change to what the launcher does; the version moves so npm shows the current README.

- The README lists every way to connect, the hosted tools, and a "Use it for" section that links the task guides
  (PDF parsing over MCP, a yes/no classifier over MCP, scanned PDFs in Codex and Claude Code).
- `package.json` adds the keywords `pdf`, `ocr`, `document-parsing`, `classifier` and `guardrails`.
- The registry entry points at this npm version and at nace-mcp 0.9.0 on PyPI.

## 0.1.2 (registry entry 1.0.3)

- The README, `--help` and the startup message say `decide` needs a Nace API key or a sign-in. Without either,
  only `list_models` answers. The hosted server has no free keyless tier, so the old "free limits" wording was wrong.
- The registry entry points at this npm version.

## Registry entry 1.0.2

- The `NACE_API_KEY` description says the key is needed for `decide` and the document tools.

## Registry entry 1.0.1

- `server.json` lists the Nace icon (SVG, and PNG at 512 and 192 pixels, served from console.nace.ai), so registry directories show the logo. The npm package is unchanged at 0.1.1.

## 0.1.1

- `package.json` names the server `ai.nace/mcp` (`mcpName`), so the official MCP registry can list this package. `server.json` holds the registry entry. No change to what the launcher does.

## 0.1.0

The first release.

- `npx @nace-ai/mcp` connects a stdio MCP client to Nace's hosted server: `https://console.nace.ai/mcp`
  without a key (`decide` and `list_models` within the free limits), or `https://console.nace.ai/mcp/oauth`
  with `NACE_API_KEY`, the key `nace login` saved, or a browser sign-in (`npx @nace-ai/mcp login`).
- Messages are relayed unchanged. Requests carry `X-Nace-Client: mcp-npm-nace/<version>`.
