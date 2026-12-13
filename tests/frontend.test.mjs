import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createFrontendServer } from "../server.mjs";

async function startServer(t, options = {}) {
  const server = createFrontendServer({
    apiBaseUrl: "http://127.0.0.1:8000/codehog/hog",
    basePath: "",
    ...options,
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const address = server.address();
  return `http://127.0.0.1:${address.port}`;
}

test("serves the SPA, health and explicit backend runtime configuration", async (t) => {
  const origin = await startServer(t);
  const page = await fetch(`${origin}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /static\/js\/config\.js/);

  const config = await fetch(`${origin}/static/js/config.js`);
  assert.equal(config.status, 200);
  assert.match(await config.text(), /http:\/\/127\.0\.0\.1:8000\/codehog\/hog/);

  const health = await fetch(`${origin}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok", service: "codehog-frontend" });
});

test("supports the production /codehog mount and serves frontend-owned assets", async (t) => {
  const origin = await startServer(t, { basePath: "/codehog" });
  const page = await fetch(`${origin}/codehog/`);
  assert.equal(page.status, 200);

  const image = await fetch(`${origin}/codehog/static/img/logo/logo-64.webp`);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/webp");

  const missingBackendAsset = await fetch(`${origin}/codehog/hog/course`);
  assert.equal(missingBackendAsset.status, 404);
});

test("sets a restrictive CSP with only the configured API origin", async (t) => {
  const origin = await startServer(t);
  const response = await fetch(`${origin}/`);
  const csp = response.headers.get("content-security-policy");
  assert.match(csp, /connect-src 'self' http:\/\/127\.0\.0\.1:8000/);
  assert.doesNotMatch(csp, /connect-src[^;]*\*/);
  assert.equal(response.headers.get("x-frame-options"), "DENY");

  const traversal = await fetch(`${origin}/static/%2e%2e%2fserver.mjs`);
  assert.ok([403, 404].includes(traversal.status));
});
