import { assertScene, validateScene } from "../src/scene.mjs";
import { renderSvg } from "../src/render.mjs";

let scene;
let selectedId = null;
let drag = null;
const $ = (selector) => document.querySelector(selector);
const status = (message) => {
  $("#status").textContent = message;
  setTimeout(() => {
    if ($("#status").textContent === message) $("#status").textContent = "";
  }, 4500);
};
const safe = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const chosen = () => scene.elements.find((e) => e.id === selectedId);

function update() {
  $("#scene-title").value = scene.title || "";
  $("#scene-bg").value = scene.canvas.background;
  $("#scene-ratio").value = `${scene.canvas.width}x${scene.canvas.height}`;
  $("#canvas-size").textContent =
    `${scene.canvas.width} × ${scene.canvas.height} px`;
  $("#evidence-text").textContent =
    scene.evidence || "使用真实商品时，请核对每项功能、规格和素材使用权。";
  $("#layer-count").textContent = `${scene.elements.length} 个`;
  $("#layers").innerHTML = scene.elements
    .map(
      (e) =>
        `<button class="layer ${e.id === selectedId ? "active" : ""}" data-id="${safe(e.id)}"><span class="layer-icon">${{ text: "T", image: "▧", callout: "⌖", rect: "▭", ellipse: "○", line: "╱" }[e.type]}</span><span class="layer-name">${safe(e.text || e.id)}</span></button>`,
    )
    .join("");
  $("#stage").innerHTML = renderSvg(scene);
  if (selectedId)
    $(
      '#stage svg [data-element-id="' + CSS.escape(selectedId) + '"]',
    )?.classList.add("selected");
  renderInspector();
}

function renderInspector() {
  const e = chosen();
  if (!e) {
    $("#inspector").innerHTML = '<div class="empty-state">尚未选择元素</div>';
    return;
  }
  const field = (key, label, type = "number") =>
    `<div><label for="prop-${key}">${label}</label><input id="prop-${key}" data-prop="${key}" type="${type}" value="${safe(e[key] ?? "")}"></div>`;
  let html = `<div><span class="eyebrow">${safe(e.type.toUpperCase())}</span><h3>${safe(e.id)}</h3></div>`;
  if ("text" in e)
    html += `<div><label for="prop-text">文案</label><textarea id="prop-text" data-prop="text">${safe(e.text)}</textarea></div>`;
  html += `<div class="prop-grid">${field("x", "X 坐标")}${field("y", "Y 坐标")}`;
  if ("width" in e) html += field("width", "宽度");
  if ("height" in e) html += field("height", "高度");
  if ("fontSize" in e) html += field("fontSize", "字号");
  if (e.type === "callout")
    html += field("targetX", "指向 X") + field("targetY", "指向 Y");
  html += "</div>";
  if (e.type === "text" || e.type === "callout")
    html += field("color", "文字颜色", "color");
  if (e.type === "rect" || e.type === "ellipse")
    html += field("fill", "填充颜色", "color");
  html += '<button id="delete-element" class="danger">删除元素</button>';
  $("#inspector").innerHTML = html;
}

function select(id) {
  selectedId = id;
  update();
}
function setScene(value) {
  scene = assertScene(value);
  selectedId = null;
  update();
}

async function loadExample() {
  const response = await fetch("../examples/luma-lamp.json");
  if (!response.ok) throw new Error("案例加载失败");
  setScene(await response.json());
  status("已载入示例场景");
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function portableScene() {
  const copy = structuredClone(scene);
  for (const e of copy.elements) {
    if (e.type !== "image" || e.src.startsWith("data:")) continue;
    const response = await fetch(e.src);
    if (!response.ok) throw new Error(`无法读取图片：${e.src}`);
    const blob = await response.blob();
    e.src = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  return copy;
}

$("#open-example").addEventListener("click", () =>
  loadExample().catch((error) => status(error.message)),
);
$("#file-input").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    setScene(JSON.parse(await file.text()));
    status("已导入场景");
  } catch (error) {
    status(error.message);
  }
  event.target.value = "";
});
$("#image-input").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const src = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const id = `image-${Date.now()}`;
  scene.elements.push({
    id,
    type: "image",
    x: scene.canvas.width * 0.3,
    y: scene.canvas.height * 0.3,
    width: scene.canvas.width * 0.4,
    height: scene.canvas.height * 0.4,
    src,
  });
  select(id);
  event.target.value = "";
});
$("#save-json").addEventListener("click", () =>
  download(
    "product-scenes.json",
    new Blob([JSON.stringify(scene, null, 2)], { type: "application/json" }),
  ),
);
$("#save-svg").addEventListener("click", async () => {
  try {
    download(
      "product-scenes.svg",
      new Blob([renderSvg(await portableScene())], { type: "image/svg+xml" }),
    );
    status("SVG 已导出");
  } catch (error) {
    status(error.message);
  }
});
$("#save-png").addEventListener("click", async () => {
  try {
    const copy = await portableScene();
    const svg = new Blob([renderSvg(copy)], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(svg);
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("图片渲染失败"));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = copy.canvas.width;
    canvas.height = copy.canvas.height;
    canvas.getContext("2d").drawImage(image, 0, 0);
    URL.revokeObjectURL(url);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw new Error("PNG 导出失败");
    download("product-scenes.png", blob);
    status("PNG 已导出");
  } catch (error) {
    status(error.message);
  }
});
$("#scene-title").addEventListener("input", (event) => {
  scene.title = event.target.value;
  $("#stage").innerHTML = renderSvg(scene);
});
$("#scene-bg").addEventListener("input", (event) => {
  scene.canvas.background = event.target.value.toUpperCase();
  $("#stage").innerHTML = renderSvg(scene);
});
$("#scene-ratio").addEventListener("change", (event) => {
  const [width, height] = event.target.value.split("x").map(Number);
  const sx = width / scene.canvas.width,
    sy = height / scene.canvas.height;
  for (const e of scene.elements) {
    e.x *= sx;
    e.y *= sy;
    if ("width" in e) e.width *= sx;
    if ("height" in e) e.height *= sy;
    if ("x2" in e) e.x2 *= sx;
    if ("y2" in e) e.y2 *= sy;
    if ("targetX" in e) e.targetX *= sx;
    if ("targetY" in e) e.targetY *= sy;
    if ("fontSize" in e) e.fontSize *= Math.min(sx, sy);
  }
  scene.canvas.width = width;
  scene.canvas.height = height;
  update();
});
$("#layers").addEventListener("click", (event) => {
  const item = event.target.closest("[data-id]");
  if (item) select(item.dataset.id);
});
$("#inspector").addEventListener("input", (event) => {
  const key = event.target.dataset.prop,
    e = chosen();
  if (!key || !e) return;
  e[key] =
    event.target.type === "number"
      ? Number(event.target.value)
      : event.target.value;
  const errors = validateScene(scene);
  if (errors.length) {
    status(errors[0]);
    return;
  }
  $("#stage").innerHTML = renderSvg(scene);
  $("#layers").querySelector(
    `[data-id="${CSS.escape(e.id)}"] .layer-name`,
  ).textContent = e.text || e.id;
});
$("#inspector").addEventListener("click", (event) => {
  if (event.target.id === "delete-element") {
    scene.elements = scene.elements.filter((e) => e.id !== selectedId);
    selectedId = null;
    update();
  }
});
$("#add-text").addEventListener("click", () => {
  const id = `text-${Date.now()}`;
  scene.elements.push({
    id,
    type: "text",
    x: scene.canvas.width * 0.2,
    y: scene.canvas.height * 0.5,
    text: "新文本",
    fontSize: 42,
    weight: 600,
    color: "#173B34",
  });
  select(id);
});
$("#add-callout").addEventListener("click", () => {
  const id = `callout-${Date.now()}`;
  scene.elements.push({
    id,
    type: "callout",
    x: scene.canvas.width * 0.6,
    y: scene.canvas.height * 0.5,
    width: 260,
    height: 72,
    targetX: scene.canvas.width * 0.5,
    targetY: scene.canvas.height * 0.5,
    text: "功能亮点",
    fontSize: 25,
    fill: "#FFFFFF",
    color: "#173B34",
    stroke: "#6C927A",
  });
  select(id);
});
$("#stage").addEventListener("pointerdown", (event) => {
  const element = event.target.closest("[data-element-id]");
  if (!element) return;
  const id = element.getAttribute("data-element-id");
  const e = scene.elements.find((item) => item.id === id);
  if (!e) return;
  selectedId = id;
  const rect = $("#stage svg").getBoundingClientRect();
  drag = {
    id,
    pointerX: event.clientX,
    pointerY: event.clientY,
    x: e.x,
    y: e.y,
    x2: e.x2,
    y2: e.y2,
    sx: scene.canvas.width / rect.width,
    sy: scene.canvas.height / rect.height,
  };
  $("#stage").setPointerCapture(event.pointerId);
  update();
});
$("#stage").addEventListener("pointermove", (event) => {
  if (!drag) return;
  const e = scene.elements.find((item) => item.id === drag.id);
  if (!e) return;
  const dx = (event.clientX - drag.pointerX) * drag.sx,
    dy = (event.clientY - drag.pointerY) * drag.sy;
  e.x = Math.round(drag.x + dx);
  e.y = Math.round(drag.y + dy);
  if (e.type === "line") {
    e.x2 = Math.round(drag.x2 + dx);
    e.y2 = Math.round(drag.y2 + dy);
  }
  update();
});
$("#stage").addEventListener("pointerup", () => {
  drag = null;
});
$("#stage").addEventListener("pointercancel", () => {
  drag = null;
});
loadExample().catch((error) => status(error.message));
