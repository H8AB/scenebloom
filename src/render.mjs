import { assertScene } from "./scene.mjs";

import { LAMP, SLOT, requireFacts, demoLabel, artworkText } from "./materials.mjs";

const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const n = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);
const txt = (value, attrs = "") =>
  `<text ${attrs}>${String(value)
    .split("\n")
    .map(
      (line, i) =>
        `<tspan x="0" dy="${i ? "1.18em" : "0"}">${esc(line)}</tspan>`,
    )
    .join("")}</text>`;

function renderElement(e) {
  const id = esc(e.id);
  const base = `data-element-id="${id}"`;
  if (e.type === "rect")
    return `<rect ${base} x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" rx="${n(e.radius)}" fill="${esc(e.fill || "#FFFFFF")}"${e.opacity === undefined ? "" : ` opacity="${n(e.opacity, 1)}"`}/>`;
  if (e.type === "ellipse")
    return `<ellipse ${base} cx="${e.x + e.width / 2}" cy="${e.y + e.height / 2}" rx="${e.width / 2}" ry="${e.height / 2}" fill="${esc(e.fill || "#FFFFFF")}"${e.opacity === undefined ? "" : ` opacity="${n(e.opacity, 1)}"`}/>`;
  if (e.type === "line")
    return `<line ${base} x1="${e.x}" y1="${e.y}" x2="${e.x2}" y2="${e.y2}" stroke="${esc(e.stroke || "#1B3C38")}" stroke-width="${n(e.strokeWidth, 2)}" stroke-linecap="round"/>`;
  if (e.type === "image")
    return `<image ${base} href="${esc(e.src)}" x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" preserveAspectRatio="xMidYMid meet"${e.shadow ? ' filter="url(#soft-shadow)"' : ""}/>`;
  if (e.type === "text") {
    const attrs = `transform="translate(${e.x} ${e.y})" fill="${esc(e.color || "#172E2A")}" font-family="${esc(e.fontFamily || "PingFang SC, Microsoft YaHei, Noto Sans CJK SC, Arial, sans-serif")}" font-size="${n(e.fontSize, 36)}" font-weight="${n(e.weight, 400)}" letter-spacing="${n(e.letterSpacing)}" text-anchor="${esc(e.align || "start")}"`;
    return `<g ${base}>${txt(e.text, attrs)}</g>`;
  }
  if (e.type === "callout") {
    const width = n(e.width, 250),
      height = n(e.height, 76),
      sideX = e.targetX < e.x ? e.x : e.x + width;
    const sideY = e.y + height / 2;
    return `<g ${base}><path d="M ${e.targetX} ${e.targetY} L ${sideX} ${sideY}" fill="none" stroke="${esc(e.stroke || "#60877B")}" stroke-width="2"/><circle cx="${e.targetX}" cy="${e.targetY}" r="7" fill="${esc(e.stroke || "#60877B")}"/><rect x="${e.x}" y="${e.y}" width="${width}" height="${height}" rx="18" fill="${esc(e.fill || "#FFFFFF")}" filter="url(#soft-shadow)"/><text x="${e.x + 22}" y="${e.y + height / 2 + n(e.fontSize, 25) * 0.34}" fill="${esc(e.color || "#173B34")}" font-family="PingFang SC, Microsoft YaHei, Noto Sans CJK SC, Arial, sans-serif" font-size="${n(e.fontSize, 25)}" font-weight="600">${esc(e.text)}</text></g>`;
  }
  return "";
}

// Draw the notice last, outside the editable layer list. Keep it readable
// even when the user changes aspect ratio, background or scene title.
function banner(scene, label) {
  const { width, height } = scene.canvas;
  const size = Math.min(width / 40, height / 18);
  const h = size * 1.8;
  const w = size * (scene.language === "zh-CN" ? 11.6 : 19.5);
  const right = width - width * 0.035, top = height * 0.022;
  return `<g pointer-events="none" data-notice="true"><rect x="${right-w}" y="${top}" width="${w}" height="${h}" rx="${size/3}" fill="#633017"/><text x="${right-w/2}" y="${top + size*1.24}" font-size="${size}" fill="white" text-anchor="middle" font-weight="700" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif">${esc(label)}</text></g>`;
}

export function renderSvg(input, { facts = [], lamp } = {}) {
  const scene = assertScene(input);
  requireFacts(scene, facts);
  return draw(scene, lamp, false);
}

export function previewSvg(input, { lamp, confirmed = false } = {}) {
  return draw(assertScene(input), lamp, !confirmed);
}

// scene.title and scene.description are for the editable project only.
// A neutral accessible name prevents hidden project notes leaking into exports.
function imageName(scene) {
  if (scene.mode === "demo") return demoLabel(scene);
  return scene.language === "zh-CN" ? "商品图" : "Product image";
}

function draw(scene, lamp, draft) {
  const { width, height, background } = scene.canvas;
  for (const e of scene.elements) {
    if (e.type !== "image") continue;
    if (SLOT.test(e.src)) throw new Error("请先绑定指定的图片。");
    if (e.src === LAMP && lamp) e.src = lamp;
  }
  const lines = artworkText(scene);
  const pending = scene.mode === "product" && draft && lines.length > 0;
  const label = scene.mode === "demo" ? demoLabel(scene)
    : pending ? (scene.language === "zh-CN" ? "待确认文案" : "Unconfirmed draft") : "";
  const title = esc(pending ? label + " · " + imageName(scene) : imageName(scene));
  const description = esc(lines.filter(s => s.trim()).join(" · "));
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${title}"><title>${title}</title><desc>${description}</desc><defs><filter id="soft-shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#173B34" flood-opacity="0.12"/></filter></defs><rect width="${width}" height="${height}" fill="${esc(background)}"/>${scene.elements.map(renderElement).join("")}${label ? banner(scene, label) : ""}</svg>`;
}

export function renderHtml(scene, options) {
  const svg = renderSvg(scene, options);
  return `<!doctype html><html lang="${esc(scene.language || "en")}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(imageName(scene))}</title><style>html,body{margin:0;min-height:100%;background:#e6e8e4;display:grid;place-items:center}svg{display:block;width:min(100vw,100vh);height:auto;box-shadow:0 20px 70px #173b3424}</style>${svg}</html>`;
}
