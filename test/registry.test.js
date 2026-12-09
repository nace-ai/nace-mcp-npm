import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8"));
const pkg = read("package.json");
const server = read("server.json");

// The MCP registry refuses a server.json whose npm package does not name the
// server in `mcpName`, and lists exactly the version server.json pins.
test("package.json and server.json agree on the registry name and npm version", () => {
  assert.equal(pkg.mcpName, server.name);
  const npm = server.packages.find((p) => p.registryType === "npm");
  assert.equal(npm.identifier, pkg.name);
  assert.equal(npm.version, pkg.version);
});

// Directories that read the registry (mcptry, and clients that show a server's
// logo) score or show the listing by its icon. The registry takes HTTPS only.
test("server.json lists HTTPS icons served by console.nace.ai", () => {
  assert.ok(server.icons?.length > 0);
  for (const icon of server.icons) {
    assert.match(icon.src, /^https:\/\/console\.nace\.ai\//);
  }
});
