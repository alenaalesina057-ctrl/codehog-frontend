import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STATIC_ROOT = path.join(PROJECT_ROOT, "static");
const PUBLIC_PAGES = new Set([
  "test",
  "register",
  "login",
  "app",
  "profile",
  "shop",
  "admin",
  "terms",
  "privacy",
]);
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function normaliseBasePath(value) {
  const clean = String(value || "").trim().replace(/^\/+|\/+$/g, "");
  return clean ? `/${clean}` : "";
}

function apiConnectSource(apiBaseUrl) {
  if (apiBaseUrl.startsWith("/")) return "";
  return new URL(apiBaseUrl).origin;
}

function responseHeaders(apiBaseUrl) {
  const apiOrigin = apiConnectSource(apiBaseUrl);
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Content-Security-Policy": [
      "default-src 'self'",
      "img-src 'self' data: https:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "script-src 'self' https://cdn.jsdelivr.net",
      `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ""}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  };
}

function send(request, response, status, body, headers = {}) {
  const payload = Buffer.isBuffer(body) ? body : Buffer.from(body);
  response.writeHead(status, { "Content-Length": payload.length, ...headers });
  response.end(request.method === "HEAD" ? undefined : payload);
}

function stripBasePath(pathname, basePath) {
  if (basePath && pathname === basePath) return "/";
  if (basePath && pathname.startsWith(`${basePath}/`)) return pathname.slice(basePath.length);
  return pathname;
}

export function createFrontendServer(options = {}) {
  const apiBaseUrl = (
    options.apiBaseUrl ||
    process.env.CODEHOG_API_BASE_URL ||
    "http://127.0.0.1:8000/codehog/hog"
  ).replace(/\/$/, "");
  const basePath = normaliseBasePath(
    options.basePath ?? process.env.CODEHOG_FRONTEND_BASE_PATH ?? "",
  );
  const staticRoot = path.resolve(options.staticRoot || DEFAULT_STATIC_ROOT);
  const runtimeConfig = `window.CODEHOG_CONFIG = Object.freeze(${JSON.stringify({
    apiBaseUrl,
    basePath,
  })});\n`;

  return createServer(async (request, response) => {
    const security = responseHeaders(apiBaseUrl);
    try {
      if (!["GET", "HEAD"].includes(request.method)) {
        send(request, response, 405, "Method not allowed", {
          ...security,
          Allow: "GET, HEAD",
        });
        return;
      }

      const rawPath = new URL(request.url, "http://frontend.local").pathname;
      const pathname = stripBasePath(decodeURIComponent(rawPath), basePath);
      if (pathname.includes("\0")) {
        send(request, response, 400, "Bad path", security);
        return;
      }

      if (pathname === "/health") {
        send(
          request,
          response,
          200,
          JSON.stringify({ status: "ok", service: "codehog-frontend" }),
          { ...security, "Content-Type": "application/json; charset=utf-8" },
        );
        return;
      }

      if (pathname === "/static/js/config.js") {
        send(request, response, 200, runtimeConfig, {
          ...security,
          "Content-Type": MIME_TYPES[".js"],
          "Cache-Control": "no-store",
        });
        return;
      }

      if (pathname === "/") {
        const html = await readFile(path.join(staticRoot, "index.html"));
        send(request, response, 200, html, {
          ...security,
          "Content-Type": MIME_TYPES[".html"],
          "Cache-Control": "no-store",
        });
        return;
      }

      const cleanRoute = pathname.replace(/^\//, "");
      if (PUBLIC_PAGES.has(cleanRoute) || /^lesson\/\d+$/.test(cleanRoute)) {
        response.writeHead(302, { ...security, Location: `${basePath}/#/${cleanRoute}` });
        response.end();
        return;
      }

      if (pathname.startsWith("/static/")) {
        const relative = pathname.slice("/static/".length);
        const filePath = path.resolve(staticRoot, relative);
        if (filePath !== staticRoot && !filePath.startsWith(`${staticRoot}${path.sep}`)) {
          send(request, response, 403, "Forbidden", security);
          return;
        }
        const content = await readFile(filePath);
        send(request, response, 200, content, {
          ...security,
          "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
          "Cache-Control": pathname.endsWith("/config.js")
            ? "no-store"
            : "public, max-age=3600",
        });
        return;
      }

      send(request, response, 404, "Not found", security);
    } catch (error) {
      const status = error?.code === "ENOENT" ? 404 : 500;
      send(request, response, status, status === 404 ? "Not found" : "Server error", security);
    }
  });
}

function cliOptions(argv) {
  const options = { host: "127.0.0.1", port: Number(process.env.PORT || 7100) };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--host") options.host = argv[++index];
    else if (argument.startsWith("--host=")) options.host = argument.slice(7);
    else if (argument === "--port") options.port = Number(argv[++index]);
    else if (argument.startsWith("--port=")) options.port = Number(argument.slice(7));
    else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!options.host || !Number.isInteger(options.port) || options.port < 0 || options.port > 65535) {
    throw new Error("Invalid host or port");
  }
  return options;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { host, port } = cliOptions(process.argv.slice(2));
  const server = createFrontendServer();
  server.listen(port, host, () => {
    console.log(`CodeHogwarts frontend: http://${host}:${port}/`);
    console.log("API is configured through CODEHOG_API_BASE_URL");
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => server.close(() => process.exit(0)));
  }
}
