import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { product, copyLines, requireFacts, LAMP, isRaster } from "../src/materials.mjs";
import { assertScene } from "../src/scene.mjs";
import { renderSvg, previewSvg, renderHtml } from "../src/render.mjs";

const pixel = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+tmSUAAAAASUVORK5CYII=";
const demo = JSON.parse(await readFile(new URL("../examples/luma-lamp.zh-CN.json",import.meta.url)));
test("only an explicit mode can render", () => {
  const value = product(pixel);
  delete value.mode;
  assert.throws(() => renderSvg(value));
  assert.throws(() => renderSvg({...value,mode:"demo"}));
  assert.throws(() => renderSvg({...demo,mode:"product"}));
  assert.throws(() => renderSvg({...demo,elements:demo.elements.filter(e=>e.type!=="image")}));
});
test("blocks paths, URLs and non-raster bytes before preview", () => {
  for (const src of ["test.png","../a.jpg","https://example.invalid/item.png",LAMP,
      "data:image/svg+xml;base64,PHN2Zy8+","data:image/png;base64,PHN2Zy8+"]) {
    assert.throws(() => previewSvg(product(src)));
  }
  assert.ok(isRaster(pixel));
  assert.doesNotThrow(() => assertScene(product("asset:front")));
  assert.throws(() => renderSvg(product("asset:front")));
});
test("the demo notice is independent of title, layers, aspect ratio and evidence", () => {
  const value=structuredClone(demo);
  value.title=value.evidence="";
  value.elements=value.elements.filter(e=>e.type==="image");
  for (const w of [900,1200,1600]) {
    value.canvas.width=w;
    for (const output of [previewSvg(value),renderHtml(value),renderSvg(value)]) {
      assert.match(output,/data-notice="true".*虚构演示 · 非真实商品/);
      assert.ok(output.lastIndexOf("虚构演示") > output.lastIndexOf("<image "));
    }
  }
});
test("a new product contains only the selected photo", () => {
  const value=product(pixel);
  assert.equal(value.elements.length,1);
  assert.deepEqual(copyLines(value),[]);
  assert.doesNotMatch(JSON.stringify(value),/LUMA|灯罩|亮度|轻触|demo|lamp|HOME/);
});
test("only exact confirmed fields permit export", () => {
  const value=product(pixel);
  value.title="样例";
  value.elements.push({id:"note",type:"callout",x:10,y:10,targetX:0,targetY:0,text:"绿色"});
  value.facts=["样例","绿色"];
  assert.match(previewSvg(value),/待确认文案/);
  assert.throws(()=>renderSvg(value));
  assert.throws(()=>renderHtml(value,{facts:["样例"]}));
  assert.match(renderHtml(value,{facts:["绿色"]}), /绿色/);
  assert.match(renderSvg(value,{facts:["样例","绿色"]}),/绿色/);
  value.elements[1].text="蓝色";
  assert.throws(()=>renderSvg(value,{facts:["样例","绿色"]}));
  value.elements[1].text="";
  assert.throws(()=>requireFacts(value,["样例"]));
});

test("metadata-only changes neither request review nor alter the public artwork", () => {
  const clean = product(pixel);
  const named = {...clean, title:"绿色包装", description:"试制记录"};
  assert.deepEqual(copyLines(named),[]);
  assert.equal(renderSvg(clean),renderSvg(named));
  assert.equal(previewSvg(named),renderSvg(clean));
  assert.equal(renderHtml(clean),renderHtml(named));
  assert.doesNotMatch(renderHtml(named), /绿色包装|试制记录|待确认/);
  assert.equal(assertScene(named).title,"绿色包装");
});
test("a heading matching the project name still needs independent review", () => {
  const value=product(pixel);
  value.title="绿色包装";
  value.elements.push({id:"heading",type:"text",x:50,y:80,text:value.title,fontSize:42});
  assert.deepEqual(copyLines(value),["绿色包装"]);
  assert.throws(()=>renderSvg(value));
  assert.match(previewSvg(value),/待确认文案/);
  const svg=renderSvg(value,{facts:["绿色包装"]});
  assert.match(svg,/<tspan[^>]*>绿色包装<\/tspan>/);
  value.title="新项目名";
  assert.equal(renderSvg(value,{facts:["绿色包装"]}),svg);
  value.elements[1].text="新标题";
  assert.throws(()=>renderSvg(value,{facts:["绿色包装"]}));
});
test("revised callouts need the new wording and omit superseded wording", () => {
  const value=product(pixel);
  value.elements.push({id:"note",type:"callout",x:10,y:10,targetX:0,targetY:0,text:"绿色"});
  assert.doesNotThrow(()=>renderSvg(value,{facts:["绿色"]}));
  value.elements[1].text="绿色外包装";
  assert.throws(()=>renderHtml(value,{facts:["绿色"]}));
  const html = renderHtml(value,{facts:["绿色外包装"]});
  assert.match(html,/>绿色外包装<\/text>/);
  assert.doesNotMatch(html,/>绿色<\/text>/);
});
