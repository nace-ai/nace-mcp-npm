#!/usr/bin/env node
import { parseArgs } from "node:util";
import { KEYLESS_URL, looksLikeKey, pickTarget, resolveApiKey, SIGNED_IN_URL } from "../src/config.js";
import { hasSignIn, signOut } from "../src/oauth.js";
import { serve, signIn } from "../src/proxy.js";
import { VERSION } from "../src/version.js";

const HELP = `Usage: nace-ai-mcp [command] [options]

Connects a stdio MCP client to Nace's hosted MCP server. Your agent runs it;
stdout carries the protocol, and messages go to stderr.

Commands:
  (none)     Serve over stdio.
  login      Sign in to Nace in your browser and save the sign-in.
  logout     Forget the saved sign-in.

Options:
  --keyless       Use ${KEYLESS_URL} (decide, list_models, and route with a key).
  --url URL       Connect to another MCP URL.
  -v, --version   Print the version.
  -h, --help      Print this help.

Which server it uses:
  NACE_API_KEY, or the key \`nace login\` saved  ->  ${SIGNED_IN_URL} with the key
  a saved \`login\`                             ->  ${SIGNED_IN_URL} signed in
  neither                                     ->  ${KEYLESS_URL}, list_models only (decide needs a key)

Docs: https://console.nace.ai/docs/developer-tools/hosted-mcp
The PyPI server is \`uvx nace-mcp\`. \`npx nace-mcp\` is an unrelated package.`;

function fail(message) {
  console.error(message);
  process.exit(2);
}

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      keyless: { type: "boolean" },
      url: { type: "string" },
      version: { type: "boolean", short: "v" },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (err) {
  fail(`${err.message}\n\n${HELP}`);
}
const { values, positionals } = parsed;
const command = positionals[0];

if (values.help) {
  console.log(HELP);
  process.exit(0);
}
if (values.version) {
  console.log(`@nace-ai/mcp ${VERSION}`);
  process.exit(0);
}
if (values.url) {
  try {
    const u = new URL(values.url);
    if (u.protocol !== "https:" && !["127.0.0.1", "localhost", "[::1]"].includes(u.hostname))
      fail("--url must be https (or a loopback http URL).");
  } catch {
    fail(`--url is not a URL: ${values.url}`);
  }
}

if (command === "login") {
  const url = values.url ?? SIGNED_IN_URL;
  try {
    await signIn(url, { log: (m) => console.error(m) });
    console.error(`Signed in. Agents that run \`npx @nace-ai/mcp\` now use ${url}.`);
    process.exit(0);
  } catch (err) {
    fail(`Sign-in failed: ${err?.message ?? err}`);
  }
} else if (command === "logout") {
  signOut();
  console.error("Signed out.");
  process.exit(0);
} else if (command !== undefined) {
  fail(`Unknown command: ${command}\n\n${HELP}`);
}

const apiKey = resolveApiKey();
if (apiKey && !looksLikeKey(apiKey))
  console.error("NACE_API_KEY does not look like a Nace key (nace_sk_...); sending it anyway.");
const target = pickTarget({
  url: values.url,
  apiKey,
  keyless: values.keyless,
  signedIn: hasSignIn(values.url ?? SIGNED_IN_URL),
});
console.error(`@nace-ai/mcp ${VERSION}: ${target.url} (${target.auth === "none" ? "no key: list_models only" : target.auth === "key" ? "API key" : "signed in"})`);
await serve({ url: target.url, apiKey: target.auth === "key" ? apiKey : undefined, oauth: target.auth === "oauth" });
