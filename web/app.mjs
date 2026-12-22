import { assertScene, validateScene } from "../src/scene.mjs";
import { renderSvg, previewSvg } from "../src/render.mjs";

import { LIMIT, LAMP, isRaster, artworkText, copyLines, product, requireFacts, demoLabel } from "../src/materials.mjs";
import { preferredLanguage, rememberLanguage, translate } from "./i18n.mjs";

import { measure, findSlot, conflict, outline } from "./placement.mjs";

let language = preferredLanguage();
const t = (english) => translate(english, language);

let revision = 0;
let lamp = null;
let pending = null;
let scene;
let selectedId = null;
let drag = null;
let autoId = null;
const $ = (selector) => document.querySelector(selector);
let statusTimer;
const status = (message) => {
  clearTimeout(statusTimer);
  if (!scene) { $("#start-status").textContent = message; return; }
  $("#status").textContent = message;
  if (message) statusTimer = setTimeout(() => { $("#status").textContent = ""; }, 4500);
};
const safe = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const chosen = () => scene.elements.find((e) => e.id === selectedId);

function update(place = false) {
  $("#scene-title").value = scene.title || "";
  $("#scene-bg").value = scene.canvas.background;
  $("#scene-ratio").value = `${scene.canvas.width}x${scene.canvas.height}`;
  $("#canvas-size").textContent =
    `${scene.canvas.width} × ${scene.canvas.height} px`;
  const demo = scene.mode === "demo";
  $(".mode-strip").classList.toggle("demo", demo);
  $("#mode").textContent = demo ? demoLabel(scene) : t("Real product");
  $("#evidence-text").textContent = demo ? demoLabel(scene) : t("Verify the text and callouts again after changing them or replacing the photo.");
  $("#layer-count").textContent = `${scene.elements.length}`;
  $("#layers").innerHTML = scene.elements
    .map(
      (e) =>
        `<button class="layer ${e.id === selectedId ? "active" : ""}" data-id="${safe(e.id)}"><span class="layer-icon">${{ text: "T", image: "▧", callout: "⌖", rect: "▭", ellipse: "○", line: "╱" }[e.type]}</span><span class="layer-name">${safe(e.text || e.id)}</span></button>`,
    )
    .join("");
  renderStage(place);
  renderInspector();
}

function renderInspector() {
  const e = chosen();
  if (!e) {
    $("#inspector").innerHTML =
      `<div class="empty-state">${t("No element selected")}</div>`;
    return;
  }
  const field = (key, label, type = "number") =>
    `<div><label for="prop-${key}">${label}</label><input id="prop-${key}" data-prop="${key}" type="${type}" value="${safe(e[key] ?? "")}"></div>`;
  let html = `<div><span class="eyebrow">${safe(t(e.type))}</span><h3>${safe(t("Edit selected item"))}</h3></div>`;
  if ("text" in e)
    html += `<div><label for="prop-text">${t("Text")}</label><textarea id="prop-text" data-prop="text">${safe(e.text)}</textarea></div>`;
  if (e.type === "image")
    html += `<label class="button" for="replace-image-input">${t(scene.mode === "demo" ? "Choose a photo to leave the demo" : "Replace image")}<input id="replace-image-input" type="file" accept="image/png,image/jpeg,image/webp" hidden></label>`;
  if (e.type === "text" || e.type === "callout")
    html += field("color", t("Text color"), "color");
  if (e.type === "rect" || e.type === "ellipse")
    html += field("fill", t("Fill"), "color");
  html += `<details class="advanced-properties"><summary>${t("Fine positioning")}</summary><div class="prop-grid">${field("x", t("X position"))}${field("y", t("Y position"))}`;
  if ("width" in e) html += field("width", t("Width"));
  if ("height" in e) html += field("height", t("Height"));
  if ("fontSize" in e) html += field("fontSize", t("Font size"));
  if (e.type === "callout")
    html += field("targetX", t("Target X")) + field("targetY", t("Target Y"));
  html += "</div></details>";
  html += `<button id="delete-element" class="danger">${t("Delete element")}</button>`;
  $("#inspector").innerHTML = html;
}

function select(id, fresh = false) {
  autoId = fresh ? id : null;
  selectedId = id;
  update(fresh);
}
function facts() {
  return $("#confirm").checked ? copyLines(scene) : [];
}
function canExport() {
  if (!scene) return false;
  try { requireFacts(scene, facts()); return true; }
  catch { return false; }
}
function renderStage(place = false) {
  const real = scene.mode === "product";
  const blank = real && artworkText(scene).some(text => !text.trim());
  $(".review").hidden = !real || (!copyLines(scene).length && !blank);
  $("#confirm").disabled = blank;
  $(".review span").textContent = t(blank ? "Please enter the confirmed text or delete the blank layer."
    : "I have verified all text and callouts on this image.");
  if (real) $("#evidence-text").textContent = [t("Verify the text and callouts again after changing them or replacing the photo."), ...copyLines(scene)].join("\n");
  const ok = canExport();
  for (const id of ["#save-json","#save-png","#save-svg"]) $(id).disabled = !ok || Boolean(pending);
  const draw = () => { $("#stage").innerHTML = previewSvg(scene, { lamp, confirmed: ok }); };
  draw();
  const hint = $("#move-hint"), e = chosen();
  hint.className = "";
  hint.textContent = t("Select an element and drag to move it.");
  if (!e) return;
  const extraPhoto = e.type === "image" && e !== scene.elements.find(item => item.type === "image");
  if (e.type === "text" || e.type === "callout" || extraPhoto) {
    let layout = measure($("#stage svg"), scene, e);
    if (place && e.id === autoId) {
      const move = findSlot(layout.box, scene.canvas, layout.obstacles, layout.pictures);
      if (move && (move.dx || move.dy)) {
        e.x += move.dx;
        e.y += move.dy;
        draw();
        layout = measure($("#stage svg"), scene, e);
        // Typing must not recreate the textarea or interrupt IME composition.
        for (const key of ["x", "y"]) {
          const field = $("#prop-" + key);
          if (field) field.value = e[key];
        }
      }
    }
    const warning = conflict(layout.box, scene.canvas, layout.obstacles);
    outline(layout.node, layout.box, warning);
    hint.className = warning ? "warning" : "active";
    const advice = extraPhoto
      ? "Overlapping or outside the canvas. Drag the image or reduce its size."
      : "Overlapping or outside the canvas. Drag the box, shorten the text or reduce the font size.";
    hint.textContent = t(warning ? advice
      : "Drag inside the dashed box to position this layer. The guide is not exported.");
  }
  $('#stage svg [data-element-id="' + CSS.escape(e.id) + '"]')?.classList.add("selected");
}
function invalidateCopy() {
  status("");
  $("#confirm").checked = false;
  ++revision;
}
function showPage() {
  $("#welcome").hidden = Boolean(scene);
  for (const id of [".layout","#save-png",".advanced-actions"]) $(id).hidden = !scene;
  $("#stop").hidden = !scene && !pending;
  $(".advanced-actions").open = false;
  for (const id of ["#save-json","#save-png","#save-svg"])
    $(id).disabled = Boolean(pending) || !canExport();
}
function setScene(value, asset = null) {
  scene = assertScene(value);
  lamp = asset;
  invalidateCopy();
  drag = autoId = selectedId = null;
  $("#start-status").textContent = $("#status").textContent = "";
  showPage();
  update();
}

// One generation per choice. A cancelled or superseded operation cannot
// repopulate the editor, resume a fetch or start a download.
function abortPending() {
  ++revision;
  pending?.abort();
  pending = null;
}
async function action(fn) {
  abortPending();
  const controller = new AbortController();
  pending = controller;
  const current = revision;
  const alive = () => pending === controller && current === revision;
  showPage();
  try {
    await fn(alive, controller.signal);
  } catch {
    if (alive()) status(t("Could not open the file. Please select it again."));
  } finally {
    if (pending === controller) {
      pending = null;
      showPage();
    }
  }
}
$("#stop").addEventListener("click", () => {
  abortPending();
  scene = lamp = drag = autoId = selectedId = null;
  $("#confirm").checked = false;
  for (const el of document.querySelectorAll('input[type="file"],#scene-title')) el.value = "";
  for (const id of ["#stage","#layers","#inspector","#mode","#evidence-text","#status"])
    $(id).replaceChildren();
  showPage();
  status(t("Task cancelled."));
});
const rasterError = () => status(t("Choose a valid PNG, JPEG or WebP file up to 20 MB."));
function asData(file, signal) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    signal.addEventListener("abort", () => reader.abort(), { once:true });
    reader.onload = () => resolve(reader.result);
    reader.onabort = reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
async function loadDemo(alive, signal, imported) {
  let value = imported;
  if (!value) {
    const file = language === "zh-CN" ? "luma-lamp.zh-CN.json" : "luma-lamp.json";
    const response = await fetch("../examples/" + file, { signal, credentials:"omit" });
    if (!response.ok) throw Error();
    value = assertScene(await response.json());
  }
  if (!alive() || value.mode !== "demo") return;
  const asset = await fetch(LAMP, { signal, credentials:"omit" });
  if (!asset.ok) throw Error();
  const blob = await asset.blob();
  if (!alive()) return;
  const data = await asData(blob, signal);
  if (alive()) setScene(value, data);
}
function chooseDemo() {
  if (scene && !confirm(t("Replace the current project with the fictional demo?"))) return;
  action(loadDemo);
}
$("#start-demo").onclick = $("#open-example").onclick = chooseDemo;
$("#start-project").onclick = () => $("#file-input").click();
$("#start-photo").onclick = $("#switch-photo").onclick = () => $("#photo-input").click();

$("#file-input").addEventListener("change", event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  action(async (alive, signal) => {
    if (file.size > LIMIT * 3) throw Error();
    const raw = await file.text();
    if (!alive()) return;
    const value = assertScene(JSON.parse(raw));
    if (value.mode === "demo") {
      if (confirm(t("This project is fictional. Open the demo?")))
        await loadDemo(alive, signal, value);
      return;
    }
    // Opening a project only authorizes the raster bytes inside that file.
    if (value.elements.some(e => e.type === "image" && !isRaster(e.src))) throw Error();
    if (scene && !confirm(t("Clear this project and start a new product?"))) return;
    for (const e of value.elements) {
      if (e.type !== "image") continue;
      const img = new Image();
      img.src = e.src;
      await img.decode();
      if (!alive()) return;
    }
    value.evidence = "";
    setScene(value);
  });
});

function choosePhoto(input, kind) {
  const file = input.files[0], target = scene && chosen();
  input.value = "";
  if (!file) return;
  if (scene?.mode === "demo" &&
      !confirm(t("Selecting a photo starts a clean product and clears the demo. Continue?"))) return;
  if (scene?.mode === "product" && kind === "new" &&
      !confirm(t("Clear this project and start a new product?"))) return;
  action(async (alive, signal) => {
    if (file.size > LIMIT || !["image/png","image/jpeg","image/webp"].includes(file.type))
      return rasterError();
    const src = await asData(file, signal);
    if (!alive()) return;
    if (!isRaster(src)) return rasterError();
    const image = new Image();
    image.src = src;
    await image.decode();
    if (!alive()) return;
    if (kind === "new" || scene?.mode !== "product") {
      setScene(product(src, language));
      select("product");
    } else if (kind === "replace" && target?.type === "image") {
      target.src = src;
      invalidateCopy();
      update();
    } else if (kind === "add") {
      const id = "image-" + Date.now();
      scene.elements.push({id, type:"image", x:scene.canvas.width*0.55, y:scene.canvas.height*0.1,
        width:scene.canvas.width*0.4, height:scene.canvas.height*0.4, src});
      invalidateCopy();
      select(id, true);
    }
  });
}
$("#photo-input").onchange = event => choosePhoto(event.target, "new");
$("#image-input").onchange = event => choosePhoto(event.target, "add");
$("#inspector").addEventListener("change", event => {
  if (event.target.id === "replace-image-input") choosePhoto(event.target, "replace");
});
$("#confirm").onchange = () => { status(""); ++revision; renderStage(); };

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function save(format, alive) {
  if (!scene || !canExport()) return;
  const copy = structuredClone(scene);
  const opts = { facts: facts(), lamp };
  const prefix = copy.mode === "demo" ? "fictional-demo" : "product";
  if (format === "json") {
    if (copy.mode === "demo") copy.notice = demoLabel(copy);
    // Do not persist confirmations. A new task requires fresh approval.
    const value = JSON.stringify(copy, null, 2);
    if (value.length > LIMIT * 3)
      return status(t("Project exceeds 60 MB. Remove a photo or export an image."));
    return download(prefix+".json", new Blob([value], {type:"application/json"}));
  }
  const svg = new Blob([renderSvg(copy, opts)], {type:"image/svg+xml;charset=utf-8"});
  if (format === "svg") return download(prefix+".svg", svg);
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!alive()) return;
    const canvas = document.createElement("canvas");
    canvas.width = copy.canvas.width;
    canvas.height = copy.canvas.height;
    canvas.getContext("2d").drawImage(image, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!alive()) return;
    if (!blob) throw Error();
    download(prefix+".png", blob);
    status(t("PNG exported."));
  } finally { URL.revokeObjectURL(url); }
}
for (const fmt of ["json","svg","png"])
  $("#save-"+fmt).onclick = () => action(alive => save(fmt, alive));

$("#scene-title").addEventListener("input", (event) => {
  // Renaming a project changes JSON only. Existing artwork approval is valid.
  scene.title = event.target.value;
  status("");
});
$("#scene-bg").addEventListener("input", (event) => {
  status("");
  scene.canvas.background = event.target.value.toUpperCase();
  renderStage();
});
$("#scene-ratio").addEventListener("change", (event) => {
  status("");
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
  const previous = e[key];
  e[key] =
    event.target.type === "number"
      ? Number(event.target.value)
      : event.target.value;
  const errors = validateScene(scene);
  if (errors.length) {
    e[key] = previous;
    status(errors[0]);
    return;
  }
  if (key === "text") invalidateCopy();
  else status("");
  if (key === "x" || key === "y") autoId = null;
  renderStage(["text", "fontSize", "width", "height"].includes(key));
  $("#layers").querySelector(
    `[data-id="${CSS.escape(e.id)}"] .layer-name`,
  ).textContent = e.text || e.id;
});
$("#inspector").addEventListener("click", (event) => {
  if (event.target.id === "delete-element") {
    if (chosen()?.type === "image" && scene.elements.filter(e => e.type === "image").length === 1)
      return status(t("Keep at least one image."));
    invalidateCopy();
    scene.elements = scene.elements.filter((e) => e.id !== selectedId);
    autoId = selectedId = null;
    update();
  }
});
function addText(heading) {
  invalidateCopy();
  const id = `text-${Date.now()}`;
  scene.elements.push({
    id,
    type: "text",
    x: scene.canvas.width * (heading ? 0.08 : 0.2),
    y: scene.canvas.height * (heading ? 0.13 : 0.5),
    // Never fill an artwork layer from the project name.
    text: scene.mode === "demo" ? t("New text") : "",
    fontSize: heading ? Math.round(Math.min(scene.canvas.width, scene.canvas.height) / 20) : 42,
    weight: heading ? 700 : 600,
    color: "#173B34",
  });
  select(id, true);
  $("#inspector textarea")?.focus();
}
$("#add-text").addEventListener("click", () => addText(false));
$("#add-heading").addEventListener("click", () => addText(true));
$("#add-callout").addEventListener("click", () => {
  invalidateCopy();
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
    text: scene.mode === "demo" ? t("Key feature") : "",
    fontSize: 25,
    fill: "#FFFFFF",
    color: "#173B34",
    stroke: "#6C927A",
  });
  select(id, true);
  $("#inspector textarea")?.focus();
});
$("#stage").addEventListener("pointerdown", (event) => {
  const element = event.target.closest("[data-element-id]");
  if (!element) return;
  const id = element.getAttribute("data-element-id");
  const e = scene.elements.find((item) => item.id === id);
  if (!e) return;
  event.preventDefault();
  if (selectedId !== id) autoId = null;
  selectedId = id;
  const matrix = $("#stage svg").getScreenCTM();
  drag = {
    id,
    pointerX: event.clientX,
    pointerY: event.clientY,
    x: e.x,
    y: e.y,
    x2: e.x2,
    y2: e.y2,
    sx: 1 / matrix.a,
    sy: 1 / matrix.d,
  };
  $("#stage").setPointerCapture(event.pointerId);
  update();
});
$("#stage").addEventListener("pointermove", (event) => {
  if (!drag) return;
  status("");
  const e = scene.elements.find((item) => item.id === drag.id);
  if (!e) return;
  const dx = (event.clientX - drag.pointerX) * drag.sx,
    dy = (event.clientY - drag.pointerY) * drag.sy;
  if (dx || dy) autoId = null;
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
function applyLanguage() {
  document.documentElement.lang = language;
  document.title = t("SceneBloom · Scene editor");
  const selector = $("#language");
  selector.value = language;
  selector.setAttribute("aria-label", t("Language"));
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.dataset.i18n || node.textContent;
    node.dataset.i18n = key;
    node.textContent = t(key);
  });
  $("#status").textContent = "";
  if (scene) update();
}

$("#language").addEventListener("change", (event) => {
  language = event.target.value;
  rememberLanguage(language);
  applyLanguage();
});
applyLanguage();
showPage();
