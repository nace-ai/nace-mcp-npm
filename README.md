# @nace-ai/mcp

[![mcptry](https://mcptry.com/badge/ai.nace/mcp)](https://mcptry.com/servers/ai.nace/mcp)
[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/nace-ai/nace-mcp-npm)

Parse PDFs and scanned documents to Markdown and extract fields with citations. Classify text, judge LLM outputs and gate agent actions with yes/no, choice and score answers that come with probabilities.

An alternative to Docling, LlamaParse, MarkItDown and Reducto for PDF parsing and extraction, and to jev or raw logprobs for calibrated decisions.

Connect any MCP client that runs a local command (Claude Code, Codex, Cursor, Claude Desktop, OpenCode, Pi and others)
to Nace's hosted MCP server: calibrated decisions from Drex and, with a key or sign-in, document parsing and
extraction, workspace search and jobs.

It is a thin launcher. It relays the MCP messages between your agent (stdio) and
`https://console.nace.ai/mcp` (Streamable HTTP); the hosted server does the work. Nothing else runs on your machine.

> **`npx @nace-ai/mcp`, never `npx nace-mcp`.** The unscoped `nace-mcp` on npm is an unrelated server by someone else.
> Nace's local Python server is `uvx nace-mcp` on PyPI.

## Use it for

- [Give Claude Code, Cursor or Codex an MCP server that parses PDFs to Markdown and extracts structured data into a JSON Schema, with a citation per field](https://console.nace.ai/docs/tasks/mcp-server-pdf-parsing)
- [Give a coding agent an MCP server with a cheap classifier: a tool that answers yes/no questions with a probability](https://console.nace.ai/docs/tasks/mcp-server-yes-no-classifier)
- [Let Codex or Claude Code read the scanned PDFs in a repo, and the tables inside them](https://console.nace.ai/docs/tasks/scanned-pdfs-in-codex-and-claude-code)

## Quick start

```bash
claude mcp add nace -- npx -y @nace-ai/mcp
```

Run `/mcp` in Claude Code to check that it connected. Without a key, only `list_models` answers: `decide` needs a
Nace API key or a sign-in, and called without one it says how to add a key. A new account gets $5 of usage to try it.

With a key from the [API Keys page](https://console.nace.ai/dashboard/api-keys), the agent also gets workspaces,
document parsing and extraction, and jobs:

```bash
claude mcp add nace --env NACE_API_KEY=nace_sk_... -- npx -y @nace-ai/mcp
```

Or sign in with your Nace account once, in a terminal, instead of using a key:

```bash
npx @nace-ai/mcp login
```

Node.js 20 or later.

## Ways to connect

This launcher is one of four ways to reach Nace's tools. All of them need a Nace API key or a sign-in for anything
beyond `list_models`.

| Way | Use it when | Tools |
| --- | --- | --- |
| `https://console.nace.ai/mcp` | Your client connects to a URL (Streamable HTTP) and you want decisions. | `decide`, `list_models`, `route` |
| `https://console.nace.ai/mcp/oauth` | You use a Claude or ChatGPT connector (OAuth sign-in), or a client that sends an `Authorization` header. | 35: decisions, documents, workspaces, domains, jobs |
| `npx -y @nace-ai/mcp` (this package) | Your client only runs a local command. It relays to one of the two URLs above. | Same as the URL it relays to |
| `uvx nace-mcp` ([PyPI](https://pypi.org/project/nace-mcp/)) | You want local file uploads, image files for `decide`, saved-schema edits or job file downloads. | 44 |

The [remote MCP server docs](https://console.nace.ai/docs/developer-tools/hosted-mcp) cover the two URLs and the
[local MCP server docs](https://console.nace.ai/docs/developer-tools/mcp) cover `uvx nace-mcp`.

## Tools

With a key or a sign-in, the agent gets these tools from `https://console.nace.ai/mcp/oauth`:

| Group | Tools |
| --- | --- |
| Decisions | `decide` (yes/no, choice and score questions, each answer with probabilities), `list_models`, `route`, `locate_text`, `box_image` |
| Documents | `parse_document` (PDF, scans, Office files, HTML and email to Markdown, with OCR), `extract_document` (JSON Schema fields with the page or cell range they came from), `split_document`, `classify_document`, `ground_document`, `list_extraction_schemas`, `get_extraction_schema` |
| Jobs | `list_jobs`, `get_job`, `get_job_file` |
| Workspaces | `list_workspaces`, `list_workspace_files`, `get_workspace_stats`, `search_workspace`, `ask_workspace_qa`, `create_workspace`, `upload_workspace_file`, `ingest_workspace`, `delete_workspace`, `delete_workspace_file`, `list_storage_connections` |
| Domains | `list_domains`, `get_domain`, `create_domain`, `update_domain`, `publish_domain`, `duplicate_domain` |
| Account | `get_account_status`, `get_workspace_usage`, `get_profile` |

`decide` returns probabilities, not generated text: pick a threshold for each question by what a wrong answer costs.
Document tools start a job and wait for it; a failed or cancelled job is not charged.

## Which server it connects to

| You have | It connects to | Tools |
| --- | --- | --- |
| `NACE_API_KEY`, or the key `nace login` / `nace-mcp login` saved in `~/.nace/config.toml` | `https://console.nace.ai/mcp/oauth` with the key | Decisions, workspaces, documents, jobs |
| A sign-in saved by `npx @nace-ai/mcp login` | `https://console.nace.ai/mcp/oauth`, signed in | Decisions, workspaces, documents, jobs |
| Neither | `https://console.nace.ai/mcp` | `list_models` (`decide` asks for a key) |

`--keyless` uses `https://console.nace.ai/mcp` even with a key (it has `route`, which needs a key). The
[remote MCP server docs](https://console.nace.ai/docs/developer-tools/hosted-mcp) list every tool.

## Other agents

Codex:

```bash
codex mcp add nace --env NACE_API_KEY=nace_sk_... -- npx -y @nace-ai/mcp
```

Cursor (`~/.cursor/mcp.json`), Claude Desktop (`claude_desktop_config.json`) and other clients with an `mcpServers` file:

```json
{
  "mcpServers": {
    "nace": {
      "command": "npx",
      "args": ["-y", "@nace-ai/mcp"],
      "env": { "NACE_API_KEY": "nace_sk_..." }
    }
  }
}
```

OpenCode (`opencode.json`):

```json
{ "mcp": { "nace": { "type": "local", "command": ["npx", "-y", "@nace-ai/mcp"], "enabled": true } } }
```

Leave out the key to use a saved sign-in; with neither, only `list_models` answers. Don't write a key into a config file you commit.

## Guides

- [Convert scanned PDFs to Markdown with OCR](https://console.nace.ai/docs/tasks/scanned-pdf-to-markdown)
- [Extract invoice data from PDFs to JSON with citations](https://console.nace.ai/docs/tasks/extract-invoice-data)
- [LLM-as-a-judge with a probability instead of a 1-10 score](https://console.nace.ai/docs/tasks/llm-as-a-judge)
- [Check an AI agent's shell commands and tool calls before they run](https://console.nace.ai/docs/tasks/check-agent-tool-calls)

## Commands

| Command | What it does |
| --- | --- |
| `nace-ai-mcp` | Serve over stdio. Your agent runs it. Stdout carries the protocol; messages go to stderr. |
| `nace-ai-mcp login` | Sign in to Nace in your browser. The sign-in is saved to `~/.nace/mcp-oauth.json` (mode 0600). |
| `nace-ai-mcp logout` | Forget the saved sign-in. |
| `--keyless` | Use `https://console.nace.ai/mcp` even with a key. |
| `--url URL` | Connect to another MCP URL (https, or loopback http). |
| `--version`, `--help` | Print the version or the usage. |

`npx @nace-ai/mcp <command>` runs the same commands without installing.

| Variable | Use |
| --- | --- |
| `NACE_API_KEY` | API key; wins over the saved one. |
| `NACE_CONFIG_PATH` | Where the saved key is read from (default `~/.nace/config.toml`). |
| `NACE_MCP_OAUTH_PATH` | Where the sign-in is saved (default `~/.nace/mcp-oauth.json`). |
| `NACE_MCP_NO_BROWSER` | Print the sign-in link instead of opening a browser. |

Requests carry `X-Nace-Client: mcp-npm-nace/<version>`, so Nace can count how this launcher is used. They carry no
other information about your machine.

## Development

```bash
npm ci
npm test                    # unit tests and a relay test against a local stand-in server
node scripts/smoke.mjs      # live: start the launcher and list the hosted server's tools
```

## License

MIT
