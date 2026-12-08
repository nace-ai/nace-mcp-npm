import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { VERSION } from "../src/version.js";

// A stand-in for the hosted server: stateless Streamable HTTP, one tool, and a log of headers.
const seen = [];
let refuse = false;
let server;
let url;

before(async () => {
  server = createServer(async (req, res) => {
    seen.push({ method: req.method, headers: req.headers });
    if (refuse) {
      res.writeHead(401).end();
      return;
    }
    if (req.method !== "POST") {
      res.writeHead(405).end();
      return;
    }
    const mcp = new McpServer({ name: "fake-drex", version: "9.9.9" });
    mcp.registerTool("decide", { description: "fake" }, async () => ({ content: [{ type: "text", text: "ok" }] }));
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await mcp.connect(transport);
    await transport.handleRequest(req, res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}/mcp`;
});

after(() => server.close());

async function connect(env) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../bin/nace-ai-mcp.js", import.meta.url).pathname, "--url", url],
    env: { PATH: process.env.PATH, NACE_CONFIG_PATH: "/nonexistent", ...env },
    stderr: "pipe",
  });
  const client = new Client({ name: "claude-code", version: "1" });
  await client.connect(transport);
  return client;
}

test("relays tools/list and identifies itself as mcp-npm-nace", async () => {
  seen.length = 0;
  const client = await connect({ NACE_API_KEY: "nace_sk_test" });
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name), ["decide"]);
  const result = await client.callTool({ name: "decide", arguments: {} });
  assert.equal(result.content[0].text, "ok");
  await client.close();

  const posts = seen.filter((r) => r.method === "POST");
  assert.ok(posts.length >= 3);
  for (const { headers } of posts) {
    assert.equal(headers["x-nace-client"], `mcp-npm-nace/${VERSION}`);
    assert.equal(headers.authorization, "Bearer nace_sk_test");
  }
  // After initialize, every request carries the negotiated protocol version.
  assert.ok(posts.slice(1).every(({ headers }) => headers["mcp-protocol-version"]));
});

test("sends no Authorization without a key", async () => {
  seen.length = 0;
  const client = await connect({});
  await client.listTools();
  await client.close();
  assert.ok(seen.every(({ headers }) => headers.authorization === undefined));
});

test("a refused key comes back as an error that says what to do", async () => {
  refuse = true;
  try {
    await assert.rejects(connect({ NACE_API_KEY: "nace_sk_bad" }), /refused the API key/);
  } finally {
    refuse = false;
  }
});
