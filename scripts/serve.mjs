#!/usr/bin/env node
import http from "node:http";
import { readFile } from "node:fs/promises";
import { constants } from "node:fs";

const port = Number(process.env.PORT ?? 4173);
const files = new Set([
  "/web/index.html", "/web/style.css", "/web/app.mjs", "/web/i18n.mjs", "/web/placement.mjs",
  "/src/render.mjs", "/src/scene.mjs", "/src/materials.mjs",
  "/examples/luma-lamp.json", "/examples/luma-lamp.zh-CN.json", "/assets/luma-lamp.svg",
]);
const mime = { html: "text/html", mjs: "text/javascript", json: "application/json",
  svg: "image/svg+xml", css: "text/css" };
const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== "GET" || req.headers.host !== "127.0.0.1:" + server.address().port)
      throw Error();
    const name = req.url;
    if (name === "/") {
      res.writeHead(302, { Location: "/web/index.html" });
      return res.end();
    }
    if (!files.has(name)) throw Error();
    const data = await readFile(new URL(".." + name, import.meta.url),
      { flag: constants.O_RDONLY | constants.O_NOFOLLOW });
    res.writeHead(200, {
      "Content-Type": mime[name.split(".").at(-1)] + "; charset=utf-8",
      "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src data: blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
server.listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + server.address().port));
