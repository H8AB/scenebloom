---
name: product-scenes
description: Product Scenes。用图片和标注展示产品功能、装修方案或广告卖点，生成可编辑的场景图。Create editable, labeled graphics for ecommerce listings, interior concepts and advertisements.
license: MIT
---

# Product Scenes

Turn product information and user-provided visual assets into a clear, editable scene. The canonical source is a versioned JSON scene; the rendered SVG, HTML, and PNG are derivatives.

The bundled renderer needs Node.js 20 or newer. Visual editing and PNG export need a browser. Image generation is optional.

## Workflow

1. Identify the audience, use case, target size, product facts, available photos or drawings, and any brand rules. Use a 1200 × 1200 canvas for an unspecified ecommerce square; otherwise follow the requested format. Preserve the user's exact product name and brand assets.
2. Separate verified facts from proposed visual ideas. Use only supported claims for real products. If a room or product image is altered or generated, describe it as a concept where the result could be mistaken for an exact photograph or guaranteed outcome. Track material sources and claim status in `evidence` or project notes.
3. Choose the composition for the request: a product hero with callouts for ecommerce, a before/after or annotated view for interiors, or a message hierarchy and call to action for advertising. Keep the key object visible; avoid callouts crossing the object or each other.
4. Build a scene JSON using [the scene format](references/scene-format.md). Prefer supplied images. If image generation or editing is needed, use a tool available in the host environment; do not assume a particular vendor API or expose credentials in the scene.
5. Render with `node scripts/render.mjs --scene <scene.json> --out <directory>`. For editing and PNG export, run `node scripts/serve.mjs` and open the local preview. Inspect the actual render at target size; fix clipped text, weak contrast, inaccurate labels, and distorted product appearance.
6. Deliver the scene JSON, the requested exports, and a brief note identifying source materials and any concept-only content. Keep source assets with the scene when they are necessary to edit it later.

## Tool fallback

The renderer has no package dependencies and produces SVG and HTML with Node.js. The browser editor exports PNG. If the host cannot execute scripts, still produce a valid scene JSON and explain which exports require a runtime; do not claim to have rendered or inspected an image that was not rendered.

For a runnable example, use [the LUMA 01 case](examples/luma-lamp.json). It depicts a fictional product and is not evidence for real product specifications.
