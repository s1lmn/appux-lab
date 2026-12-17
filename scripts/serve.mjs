import http from "node:http";
import fs from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../docs/", import.meta.url));
const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".mjs":"text/javascript; charset=utf-8", ".svg":"image/svg+xml", ".png":"image/png", ".pdf":"application/pdf" };
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reject = code => { res.writeHead(code); res.end(); };
  if (!["GET", "HEAD"].includes(req.method)) return reject(405);
  try {
    let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (path === "/") path = "/index.html";
    if (path.includes("\\") || path.split("/").some(part => part === ".." || part.startsWith("."))) return reject(404);
    const file = resolve(join(root, path));
    const key = relative(root, file);
    if (key.startsWith("..") || !types[extname(basename(file))]) return reject(404);
    const bytes = await fs.readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)], "Content-Length": bytes.length });
    res.end(req.method === "HEAD" ? undefined : bytes);
  } catch { reject(404); }
});
const port = Number(process.env.PORT ?? 4173);
server.listen(port, "127.0.0.1", () => console.log(`AppUX Lab: http://127.0.0.1:${port}`));
