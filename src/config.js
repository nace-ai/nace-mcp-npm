import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const ORIGIN = "https://console.nace.ai";
/** Keyless: `list_models` answers; `decide` and `route` need a key. */
export const KEYLESS_URL = `${ORIGIN}/mcp`;
/** An API key or a Nace sign-in: decisions, documents, workspaces and jobs. */
export const SIGNED_IN_URL = `${ORIGIN}/mcp/oauth`;

const KEY_RE = /^nace_sk_[A-Za-z0-9_-]+$/;

/** The file `nace login` and `nace-mcp login` write: `$NACE_CONFIG_PATH`, else `~/.nace/config.toml`. */
export function configPath(env = process.env) {
  return env.NACE_CONFIG_PATH || join(homedir(), ".nace", "config.toml");
}

/** The top-level `api_key = "..."` of the saved config, or null. */
export function savedApiKey(path) {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return null;
  }
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\[/.test(line)) break; // keys after a table header are not top-level
    const match = /^\s*api_key\s*=\s*"([^"\\]*)"\s*(#.*)?$/.exec(line);
    if (match) return match[1].trim() || null;
  }
  return null;
}

/** `$NACE_API_KEY`, else the key `nace login` saved, else null. */
export function resolveApiKey(env = process.env) {
  const fromEnv = env.NACE_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  return savedApiKey(configPath(env));
}

export function looksLikeKey(key) {
  return KEY_RE.test(key);
}

/**
 * Which hosted endpoint to connect to and how to authenticate.
 * Order: an explicit URL; an API key (signed-in endpoint); a saved sign-in (signed-in endpoint);
 * otherwise the keyless endpoint.
 */
export function pickTarget({ url, apiKey, signedIn, keyless }) {
  if (keyless) return { url: url ?? KEYLESS_URL, auth: apiKey ? "key" : "none" };
  if (apiKey) return { url: url ?? SIGNED_IN_URL, auth: "key" };
  if (signedIn) return { url: url ?? SIGNED_IN_URL, auth: "oauth" };
  return { url: url ?? KEYLESS_URL, auth: "none" };
}
