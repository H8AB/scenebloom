#!/usr/bin/env node
import { open, mkdir, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertScene } from "../src/scene.mjs";
import { ASK, LIMIT, SLOT, product, rasterMime, requireFacts } from "../src/materials.mjs";
import { renderHtml, renderSvg } from "../src/render.mjs";

const bundled = name => fileURLToPath(new URL("../" + name, import.meta.url));

async function readExact(file, kind) {
  const image = kind === "image";
  if (image && !/\.(png|jpe?g|webp)$/i.test(file)) throw Error("请指定 PNG、JPEG 或 WebP 图片。");
  if (kind === "scene" && !/\.json$/i.test(file)) throw Error("请指定 JSON 项目文件。");
  // Only open the exact argument. No directory listing, path guessing or link fallback.
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > (image ? LIMIT : LIMIT * 3))
      throw Error("请选择大小合适的普通文件。");
    const bytes = await handle.readFile();
    if (kind === "scene") return assertScene(JSON.parse(bytes.toString("utf8")));
    const mime = image ? rasterMime(bytes) : "image/svg+xml";
    if (!mime) throw Error("图片格式无法识别，请重新选择。");
    return "data:" + mime + ";base64," + bytes.toString("base64");
  } finally { await handle.close(); }
}

function parse(args) {
  const opt = { assets: new Map(), facts: [] };
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i], value = args[i + 1];
    if (!value || value.startsWith("--")) throw Error("请检查参数。");
    if (key === "--asset") {
      const j = value.indexOf("="), id = "asset:" + value.slice(0, j);
      if (j < 1 || !SLOT.test(id) || !value.slice(j+1) || opt.assets.has(id))
        throw Error("请为每张授权图片指定唯一的名称和文件。");
      opt.assets.set(id, value.slice(j+1));
    } else if (key === "--fact") opt.facts.push(value);
    else if (["--out","--scene","--demo","--project"].includes(key) && !opt[key.slice(2)])
      opt[key.slice(2)] = value;
    else throw Error("存在重复或不支持的参数。");
  }
  return opt;
}

async function run(args) {
  if (args.includes("--cancel")) return { status: "cancelled", message: "已取消。" };
  const { assets, facts, scene, project, demo, out } = parse(args);
  if (!demo && !project && !assets.size) return { status: "waiting", message: ASK };
  if (!out) throw Error("请指定输出目录。");
  let doc, lamp, name;
  if (demo) {
    if (assets.size || facts.length || project || !["zh-CN","en"].includes(demo))
      throw Error("演示仅使用内置素材，请单独选择语言。");
    name = demo === "zh-CN" ? "luma-lamp.zh-CN" : "luma-lamp";
    doc = await readExact(scene || bundled("examples/" + name + ".json"), "scene");
    if (doc.mode !== "demo") throw Error("请勿在演示中使用真实商品项目。");
    lamp = await readExact(bundled("assets/luma-lamp.svg"), "demo");
  } else {
    name = "product";
    if (project && (scene || assets.size)) throw Error("请单独打开包含图片的项目。");
    if (!project && !scene && assets.size !== 1) throw Error("多张图片请指定场景。");
    doc = project || scene ? await readExact(project || scene, "scene")
      : product(assets.keys().next().value);
    if (doc.mode !== "product") throw Error("这是虚构演示。请单独选择演示模式。");
    const images = doc.elements.filter(e => e.type === "image");
    if (project && images.some(e => SLOT.test(e.src)))
      throw Error("项目缺少内嵌图片，请用本次授权的附件重新绑定。");
    if (!project) {
      const refs = new Set(images.map(e => e.src));
      if (refs.size !== assets.size || [...refs].some(id => !assets.has(id)))
        throw Error("图片与本次授权清单不符，请核对附件。");
    }
    requireFacts(doc, facts);
    const loaded = new Map();
    for (const [id, file] of assets) loaded.set(id, await readExact(file, "image"));
    if (!project) for (const e of images) e.src = loaded.get(e.src);
  }
  const options = { facts, lamp };
  const svg = renderSvg(doc, options), html = renderHtml(doc, options);
  await mkdir(out, { recursive: true });
  const files = [name + ".svg", name + ".html"];
  for (const [i, file] of files.entries())
    await writeFile(path.join(out, file), [svg, html][i], { flag: "wx" });
  return { status: "rendered", mode: doc.mode, files,
    message: demo ? "虚构演示 · 非真实商品" : "已按指定素材生成。" };
}

try {
  console.log(JSON.stringify(await run(process.argv.slice(2))));
} catch (error) {
  const message = error.code === "EEXIST" ? "文件已存在，请选择新的输出目录。"
    : error.code || error instanceof SyntaxError ? "指定文件不存在或无法读取，请重新选择。" : error.message;
  console.log(JSON.stringify({ status: "blocked", message }));
  process.exitCode = 2;
}
