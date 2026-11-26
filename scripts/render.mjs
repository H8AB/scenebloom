#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { assertScene } from "../src/scene.mjs";
import { renderHtml, renderSvg } from "../src/render.mjs";

const args = process.argv.slice(2);
const value = (flag) => args[args.indexOf(flag) + 1];
if (!args.includes("--scene") || !args.includes("--out")) {
  console.error(
    "Usage: node scripts/render.mjs --scene examples/luma-lamp.json --out work/rendered",
  );
  process.exit(2);
}
const scenePath = path.resolve(value("--scene"));
const outDir = path.resolve(value("--out"));
const scene = assertScene(JSON.parse(await readFile(scenePath, "utf8")));
for (const element of scene.elements) {
  if (element.type !== "image" || /^data:|^https:\/\//.test(element.src))
    continue;
  const assetPath = path.resolve(path.dirname(scenePath), element.src);
  const workspace = process.cwd();
  if (!assetPath.startsWith(`${workspace}${path.sep}`))
    throw new Error(
      `Local image must stay inside the working directory: ${element.src}`,
    );
  const bytes = await readFile(assetPath);
  const ext = path.extname(assetPath).toLowerCase();
  const mime = {
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
  }[ext];
  if (!mime) throw new Error(`Unsupported image: ${assetPath}`);
  element.src = `data:${mime};base64,${bytes.toString("base64")}`;
}
await mkdir(outDir, { recursive: true });
const name = path.basename(scenePath, ".json");
await Promise.all([
  writeFile(path.join(outDir, `${name}.svg`), renderSvg(scene)),
  writeFile(path.join(outDir, `${name}.html`), renderHtml(scene)),
]);
console.log(`Created ${path.join(outDir, `${name}.svg`)} and ${name}.html`);
