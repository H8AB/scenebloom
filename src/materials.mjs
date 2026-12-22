// The only two ways to supply product pixels are a bound attachment or a
// raster embedded in a project deliberately opened by the user.
export const LAMP = "../assets/luma-lamp.svg";
export const SLOT = /^asset:[a-z][a-z0-9-]*$/;
export const LIMIT = 20 * 1024 * 1024;
export const ASK = "还没收到产品照片。请上传或明确指定本次要用的图片，或选择查看自带的虚构台灯演示。";
export function rasterMime(b) {
  if ([137,80,78,71,13,10,26,10].every((v,i) => b[i] === v)) return "image/png";
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
  const ascii = (i) => String.fromCharCode(...b.slice(i, i + 4));
  if (ascii(0) === "RIFF" && ascii(8) === "WEBP") return "image/webp";
  return null;
}

export function isRaster(src) {
  if (typeof src !== "string" || src.length > LIMIT * 4 / 3 + 40) return false;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([a-zA-Z0-9+/]+={0,2})$/.exec(src);
  if (!match || match[2].length % 4 !== 0) return false;
  try {
    const bytes = Uint8Array.from(atob(match[2].slice(0, 16)), c => c.charCodeAt(0));
    return rasterMime(bytes) === match[1];
  } catch { return false; }
}

export function product(src, language = "zh-CN") {
  // Never spread the previous scene or carry over any text, IDs or evidence.
  return {
    version: 1, mode: "product", language, title: "", description: "",
    scenario: "ecommerce", evidence: "",
    canvas: { width: 1200, height: 1200, background: "#FFFFFF" },
    elements: [{ id: "product", type: "image", x: 60, y: 60, width: 1080, height: 1080, src }],
  };
}

// Project metadata is not a layer. Keep review, accessibility and rendering
// based on the same two kinds of artwork text, including blank drafts.
export function artworkText(scene) {
  return scene.elements
    .filter(e => e.type === "text" || e.type === "callout")
    .map(e => e.text);
}

export function copyLines(scene) {
  if (scene.mode !== "product") return [];
  return [...new Set(artworkText(scene).filter(s => s.trim()))];
}

// Confirmation is supplied separately for this export. A scene cannot approve itself.
export function requireFacts(scene, confirmed = []) {
  if (scene.mode !== "product") return;
  if (artworkText(scene).some(text => !text.trim()))
    throw new Error("请填写或删除空白文案和标注。");
  if (!Array.isArray(confirmed) || copyLines(scene).some(text => !confirmed.includes(text)))
    throw new Error("请先核实图上的文字和标注。");
}

export function demoLabel(scene) {
  return scene.language === "zh-CN" ? "虚构演示 · 非真实商品" : "Fictional demo · Not a real product";
}
