import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { KEYLESS_URL, pickTarget, resolveApiKey, savedApiKey, SIGNED_IN_URL } from "../src/config.js";

const dir = mkdtempSync(join(tmpdir(), "nace-mcp-npm-"));
const file = (name, text) => {
  const path = join(dir, name);
  writeFileSync(path, text);
  return path;
};

test("reads the top-level api_key that nace login writes", () => {
  const path = file("a.toml", 'base_url = "https://console.nace.ai"\napi_key = "nace_sk_abc"\n');
  assert.equal(savedApiKey(path), "nace_sk_abc");
});

test("ignores an api_key inside a table and a missing file", () => {
  assert.equal(savedApiKey(file("b.toml", '[other]\napi_key = "nace_sk_no"\n')), null);
  assert.equal(savedApiKey(join(dir, "missing.toml")), null);
});

test("NACE_API_KEY wins over the saved key", () => {
  const path = file("c.toml", 'api_key = "nace_sk_saved"\n');
  assert.equal(resolveApiKey({ NACE_API_KEY: " nace_sk_env ", NACE_CONFIG_PATH: path }), "nace_sk_env");
  assert.equal(resolveApiKey({ NACE_CONFIG_PATH: path }), "nace_sk_saved");
});

test("picks the endpoint: key or sign-in -> /mcp/oauth, nothing -> keyless /mcp", () => {
  assert.deepEqual(pickTarget({ apiKey: "k" }), { url: SIGNED_IN_URL, auth: "key" });
  assert.deepEqual(pickTarget({ signedIn: true }), { url: SIGNED_IN_URL, auth: "oauth" });
  assert.deepEqual(pickTarget({}), { url: KEYLESS_URL, auth: "none" });
  assert.deepEqual(pickTarget({ apiKey: "k", keyless: true }), { url: KEYLESS_URL, auth: "key" });
  assert.deepEqual(pickTarget({ url: "http://127.0.0.1:1/mcp" }), { url: "http://127.0.0.1:1/mcp", auth: "none" });
});
