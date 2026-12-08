// Live check: start the launcher as an agent would and list the hosted server's tools.
// Usage: node scripts/smoke.mjs [launcher args...]
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [new URL("../bin/nace-ai-mcp.js", import.meta.url).pathname, ...process.argv.slice(2)],
  env: { ...process.env },
  stderr: "inherit",
});
const client = new Client({ name: "nace-mcp-smoke", version: "0" });
await client.connect(transport);
const { tools } = await client.listTools();
console.log(`server: ${client.getServerVersion()?.name} ${client.getServerVersion()?.version}`);
console.log(`tools (${tools.length}): ${tools.map((t) => t.name).join(", ")}`);
await client.close();
