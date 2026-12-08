import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

/** Fixed, so the client registered once keeps working. */
export const CALLBACK_PORT = 47821;
const REDIRECT_URL = `http://127.0.0.1:${CALLBACK_PORT}/callback`;

export function oauthStorePath(env = process.env) {
  return env.NACE_MCP_OAUTH_PATH || join(homedir(), ".nace", "mcp-oauth.json");
}

function readStore(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return {};
  }
}

function writeStore(path, data) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, JSON.stringify(data, null, 2), { mode: 0o600 });
}

/** True when a sign-in for this server URL is saved. */
export function hasSignIn(serverUrl, env = process.env) {
  return Boolean(readStore(oauthStorePath(env))[serverUrl]?.tokens);
}

export function signOut(env = process.env) {
  rmSync(oauthStorePath(env), { force: true });
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", url]]
        : ["xdg-open", [url]];
  try {
    spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
  } catch {
    // The URL is printed too.
  }
}

/**
 * Tokens and the registered client, kept per server URL in `~/.nace/mcp-oauth.json` (mode 0600).
 * Implements the SDK's OAuthClientProvider.
 */
export class FileOAuthProvider {
  constructor(serverUrl, { env = process.env, log = console.error } = {}) {
    this.serverUrl = serverUrl;
    this.path = oauthStorePath(env);
    this.log = log;
  }

  #entry() {
    return readStore(this.path)[this.serverUrl] ?? {};
  }

  #update(patch) {
    const store = readStore(this.path);
    store[this.serverUrl] = { ...store[this.serverUrl], ...patch };
    writeStore(this.path, store);
  }

  get redirectUrl() {
    return REDIRECT_URL;
  }

  get clientMetadata() {
    return {
      client_name: "Nace MCP (npm)",
      redirect_uris: [REDIRECT_URL],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    };
  }

  state() {
    const state = randomBytes(16).toString("hex");
    this.#update({ state });
    return state;
  }

  clientInformation() {
    return this.#entry().client;
  }

  saveClientInformation(client) {
    this.#update({ client });
  }

  tokens() {
    return this.#entry().tokens;
  }

  saveTokens(tokens) {
    this.#update({ tokens });
  }

  saveCodeVerifier(codeVerifier) {
    this.#update({ codeVerifier });
  }

  codeVerifier() {
    const verifier = this.#entry().codeVerifier;
    if (!verifier) throw new Error("No sign-in in progress.");
    return verifier;
  }

  invalidateCredentials(scope) {
    const entry = this.#entry();
    if (scope === "all") this.#update({ client: undefined, tokens: undefined, codeVerifier: undefined });
    else if (scope === "client") this.#update({ client: undefined });
    else if (scope === "tokens") this.#update({ tokens: undefined });
    else if (scope === "verifier") this.#update({ codeVerifier: undefined });
    return entry;
  }

  redirectToAuthorization(authorizationUrl) {
    this.log(`Sign in to Nace in your browser:\n  ${authorizationUrl.toString()}`);
    if (!process.env.NACE_MCP_NO_BROWSER) openBrowser(authorizationUrl.toString());
  }

  expectedState() {
    return this.#entry().state;
  }
}

/** Waits for the browser to come back to the loopback callback and resolves with the code. */
export function waitForCallback(provider, { timeoutMs = 5 * 60_000 } = {}) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? "/", REDIRECT_URL);
      if (url.pathname !== "/callback") {
        res.writeHead(404).end();
        return;
      }
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error");
      const stateOk = url.searchParams.get("state") === provider.expectedState();
      const ok = Boolean(code) && !error && stateOk;
      res
        .writeHead(ok ? 200 : 400, { "content-type": "text/plain; charset=utf-8" })
        .end(ok ? "Signed in to Nace. You can close this tab." : "Sign-in failed. Close this tab and try again.");
      finish(ok ? null : new Error(error ? `Sign-in refused: ${error}` : "Sign-in callback was invalid."), code);
    });
    const timer = setTimeout(() => finish(new Error("Sign-in timed out.")), timeoutMs);
    function finish(err, code) {
      clearTimeout(timer);
      server.close();
      if (err) reject(err);
      else resolve(code);
    }
    server.on("error", (err) => finish(err));
    server.listen(CALLBACK_PORT, "127.0.0.1");
  });
}
