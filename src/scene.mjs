import { LAMP, SLOT, isRaster } from "./materials.mjs";
export const SCENE_VERSION = 1;
export const ELEMENT_TYPES = [
  "rect",
  "ellipse",
  "line",
  "image",
  "text",
  "callout",
];

const finite = (value) => typeof value === "number" && Number.isFinite(value);
const color = (value) =>
  typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

export function validateScene(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input))
    return ["Scene must be an object."];
  if (!["demo", "product"].includes(input.mode))
    errors.push("请选择真实商品或虚构演示。旧项目请重新选择原图。");
  for (const k of ["title", "description", "evidence", "language"])
    if (k in input && typeof input[k] !== "string") errors.push(k + " must be text.");
  if (input.version !== SCENE_VERSION)
    errors.push(`version must be ${SCENE_VERSION}.`);
  if (
    !input.canvas ||
    !finite(input.canvas.width) ||
    !finite(input.canvas.height) ||
    input.canvas.width < 200 ||
    input.canvas.height < 200 ||
    input.canvas.width > 6000 ||
    input.canvas.height > 6000
  ) {
    errors.push("canvas width and height must be between 200 and 6000.");
  }
  if (!color(input.canvas?.background))
    errors.push("canvas.background must be a six-digit hex color.");
  if (!Array.isArray(input.elements) || input.elements.length === 0)
    errors.push("elements must be a nonempty array.");
  if (Array.isArray(input.elements) && !input.elements.some(e => e?.type === "image"))
    errors.push("请先选择图片。");
  const ids = new Set();
  for (const [index, element] of (Array.isArray(input.elements)
    ? input.elements
    : []
  ).entries()) {
    const path = `elements[${index}]`;
    if (!element || typeof element !== "object") {
      errors.push(`${path} must be an object.`);
      continue;
    }
    if (typeof element.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(element.id))
      errors.push(`${path}.id must be a lowercase slug.`);
    if (ids.has(element.id)) errors.push(`${path}.id is duplicated.`);
    ids.add(element.id);
    if (!ELEMENT_TYPES.includes(element.type))
      errors.push(`${path}.type is unsupported.`);
    for (const key of ["x", "y"])
      if (!finite(element[key]))
        errors.push(`${path}.${key} must be a number.`);
    if (["rect", "ellipse", "image"].includes(element.type)) {
      for (const key of ["width", "height"])
        if (!finite(element[key]) || element[key] <= 0)
          errors.push(`${path}.${key} must be positive.`);
    }
    if (
      ["text", "callout"].includes(element.type) &&
      typeof element.text !== "string"
    )
      errors.push(`${path}.text must be a string.`);
    if (
      element.type === "image" &&
      (typeof element.src !== "string" || !isSafeImageSource(element.src, input.mode))
    )
      errors.push(
        `${path}.src 只能使用本次授权的图片。请重新选择图片。`,
      );
    if (
      element.type === "callout" &&
      (!finite(element.targetX) || !finite(element.targetY))
    )
      errors.push(`${path} needs targetX and targetY.`);
    if (element.type === "line" && (!finite(element.x2) || !finite(element.y2)))
      errors.push(`${path} needs x2 and y2.`);
    for (const key of ["fill", "stroke", "color"])
      if (element[key] !== undefined && !color(element[key]))
        errors.push(`${path}.${key} must be a six-digit hex color.`);
  }
  return errors;
}

export function isSafeImageSource(src, mode) {
  return mode === "demo" ? src === LAMP
    : mode === "product" && (SLOT.test(src) || isRaster(src));
}

export function assertScene(input) {
  const errors = validateScene(input);
  if (errors.length) throw new Error(errors.join("\n"));
  return structuredClone(input);
}
