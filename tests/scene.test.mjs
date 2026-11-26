import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateScene } from "../src/scene.mjs";
import { renderHtml, renderSvg } from "../src/render.mjs";

const scene = JSON.parse(
  await readFile(
    new URL("../examples/luma-lamp.json", import.meta.url),
    "utf8",
  ),
);

test("example is valid and its visual landmarks render", () => {
  assert.deepEqual(validateScene(scene), []);
  const svg = renderSvg(scene);
  assert.match(svg, /viewBox="0 0 1200 1200"/);
  assert.match(svg, /Diffusing shade/);
  assert.match(svg, /Touch dimmer/);
  assert.match(svg, /data-element-id="lamp"/);
});

test("HTML exports identify the language of the scene", async () => {
  const translated = JSON.parse(
    await readFile(
      new URL("../examples/luma-lamp.zh-CN.json", import.meta.url),
      "utf8",
    ),
  );
  assert.match(renderHtml(translated), /<html lang="zh-CN">/);
  assert.match(renderSvg(translated), /柔和漫射灯罩/);
  assert.match(renderHtml(scene), /<html lang="en">/);
  const legacy = structuredClone(scene);
  delete legacy.language;
  assert.match(renderHtml(legacy), /<html lang="en">/);
});

test("rejects markup and unsupported image schemes", () => {
  const invalid = structuredClone(scene);
  invalid.elements[0].text = "<script>alert(1)</script>";
  const svg = renderSvg(invalid);
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /&lt;script&gt;/);
  invalid.elements.find((e) => e.type === "image").src = "javascript:alert(1)";
  assert.match(validateScene(invalid).join(" "), /src/);
});

test("detects duplicate IDs and absent callout targets", () => {
  const invalid = structuredClone(scene);
  invalid.elements[1].id = invalid.elements[0].id;
  delete invalid.elements.find((e) => e.type === "callout").targetX;
  const errors = validateScene(invalid).join(" ");
  assert.match(errors, /duplicated/);
  assert.match(errors, /targetX/);
});

test("handles malformed elements without throwing", () => {
  const invalid = structuredClone(scene);
  invalid.elements = { unexpected: true };
  assert.match(validateScene(invalid).join(" "), /nonempty array/);
});
