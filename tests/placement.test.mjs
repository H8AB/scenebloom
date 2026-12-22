import test from "node:test";
import assert from "node:assert/strict";
import { findSlot, conflict } from "../web/placement.mjs";

const canvas = {width:1200, height:1200};
const box = {x:96, y:92, width:240, height:84};
const headline = {x:80, y:117, width:512, height:90};
function placed(where, move) {
  return {...where, x:where.x + move.dx, y:where.y + move.dy};
}

test("a free default position is stable and does not shift on remeasurement", () => {
  assert.deepEqual(findSlot(box, canvas, []), {dx:0,dy:0});
  const moved = placed(box, findSlot(box, canvas, [headline]));
  assert.equal(conflict(moved, canvas, [headline]), false);
  assert.deepEqual(findSlot(moved, canvas, [headline]), {dx:0,dy:0});
});
test("avoid both the original headline and the fictional notice", () => {
  const avoid = [headline, {x:810, y:26, width:348, height:54}];
  const newTitle = {x:840, y:26, width:240, height:84};
  const moved = placed(newTitle, findSlot(newTitle, canvas, avoid));
  assert.equal(conflict(moved, canvas, avoid),false);
});
test("choose a free area outside a small picture if possible", () => {
  const photo = {x:60, y:60, width:720, height:720};
  const moved = placed(box, findSlot(box, canvas, [], [photo]));
  assert.equal(conflict(moved, canvas, [photo]), false);
});
test("no room or an oversized layer returns no slot and flags collisions", () => {
  const full = {x:0,y:0,...canvas};
  assert.equal(findSlot(box, canvas, [full]), null);
  assert.equal(conflict(box, canvas, [full]), true);
  const wide = {...box,width:1400};
  assert.equal(findSlot(wide, canvas, []), null);
  assert.equal(conflict(wide, canvas, []), true);
});
