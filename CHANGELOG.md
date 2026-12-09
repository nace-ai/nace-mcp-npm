# Changelog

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
