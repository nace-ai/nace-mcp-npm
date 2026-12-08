import { auth, UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { FileOAuthProvider, waitForCallback } from "./oauth.js";
import { VERSION } from "./version.js";

/** The value Nace's traffic registry knows this launcher by. */
export const CLIENT_HEADER = `mcp-npm-nace/${VERSION}`;

export function requestHeaders(apiKey) {
  return {
    "X-Nace-Client": CLIENT_HEADER,
    "User-Agent": `nace-ai-mcp/${VERSION} node/${process.versions.node}`,
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
  };
}

/** Browser sign-in against the server's authorization server. Resolves once tokens are saved. */
export async function signIn(serverUrl, { log = console.error } = {}) {
  const provider = new FileOAuthProvider(serverUrl, { log });
  // Listen before the browser opens, so a fast redirect is never missed.
  const callback = waitForCallback(provider);
  callback.catch(() => {});
  const first = await auth(provider, { serverUrl });
  if (first === "AUTHORIZED") return;
  const authorizationCode = await callback;
  const second = await auth(provider, { serverUrl, authorizationCode });
  if (second !== "AUTHORIZED") throw new Error("Sign-in did not finish.");
}

function isRequest(message) {
  return message && typeof message === "object" && "method" in message && "id" in message;
}

function errorReply(id, text) {
  return { jsonrpc: "2.0", id, error: { code: -32001, message: text } };
}

/**
 * Relay JSON-RPC between the agent (stdio) and the hosted server (Streamable HTTP), unchanged,
 * adding only the headers above. The hosted server does the work.
 */
export async function serve({ url, apiKey, oauth, log = console.error }) {
  const provider = oauth ? new FileOAuthProvider(url, { log }) : undefined;
  const remote = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers: requestHeaders(apiKey) },
    ...(provider ? { authProvider: provider } : {}),
  });
  const local = new StdioServerTransport();
  const initializeIds = new Set();
  let signingIn = null;

  const send = async (message, retried = false) => {
    try {
      await remote.send(message);
    } catch (err) {
      if (err instanceof UnauthorizedError && provider && !retried) {
        signingIn ??= signIn(url, { log }).finally(() => {
          signingIn = null;
        });
        await signingIn;
        return send(message, true);
      }
      throw err;
    }
  };

  local.onmessage = async (message) => {
    if (isRequest(message) && message.method === "initialize") initializeIds.add(message.id);
    try {
      await send(message);
    } catch (err) {
      const text =
        err instanceof UnauthorizedError || err?.code === 401 || err?.code === 403
          ? apiKey
            ? "Nace refused the API key. Create one at https://console.nace.ai/dashboard/api-keys and set NACE_API_KEY, or run `nace login`."
            : "Nace needs you to sign in again: run `npx @nace-ai/mcp login` in a terminal."
          : `Could not reach Nace at ${url}: ${err?.code ? `HTTP ${err.code} ` : ""}${err?.message ?? err}`;
      log(text);
      if (isRequest(message)) await local.send(errorReply(message.id, text)).catch(() => {});
    }
  };

  remote.onmessage = async (message) => {
    if ("id" in message && initializeIds.delete(message.id) && message.result?.protocolVersion) {
      remote.setProtocolVersion(message.result.protocolVersion);
    }
    await local.send(message).catch((err) => log(`stdout write failed: ${err?.message ?? err}`));
  };
  remote.onerror = (err) => log(`nace: ${err?.message ?? err}`);

  let closing = false;
  const shutdown = async () => {
    if (closing) return;
    closing = true;
    await remote.terminateSession?.().catch(() => {});
    await remote.close().catch(() => {});
    await local.close().catch(() => {});
    process.exit(0);
  };
  local.onclose = shutdown;
  process.stdin.on("end", shutdown);
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await remote.start();
  await local.start();
}
