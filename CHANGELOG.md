# Changelog

## 0.1.0

The first release.

- `npx @nace-ai/mcp` connects a stdio MCP client to Nace's hosted server: `https://console.nace.ai/mcp`
  without a key (`decide` and `list_models` within the free limits), or `https://console.nace.ai/mcp/oauth`
  with `NACE_API_KEY`, the key `nace login` saved, or a browser sign-in (`npx @nace-ai/mcp login`).
- Messages are relayed unchanged. Requests carry `X-Nace-Client: mcp-npm-nace/<version>`.
