---
name: scenebloom
description: Create editable product visuals with labeled features for ecommerce listings, interior design concepts and ads. Use when someone wants to show how a product looks or works in context.
license: MIT
---

# SceneBloom

Turn product information and user-provided visual assets into a clear, editable scene. Show the finished image first and explain edits in everyday language. Keep the versioned JSON scene as an internal editing source unless the user asks for it.

Use English for new scene copy by default. If the user requests Chinese, use Simplified Chinese and the [Chinese example](examples/luma-lamp.zh-CN.json). Preserve supplied brand names and copy unless the user asks for translation.

The bundled renderer needs Node.js 20 or newer. Visual editing and PNG export need a browser. Image generation is optional.

## Workflow

1. Identify the audience, use case, target size, product facts, available photos or drawings, and any brand rules. Use a 1200 × 1200 canvas for an unspecified ecommerce square; otherwise follow the requested format. Preserve the user's exact product name and brand assets.
2. Separate verified facts from proposed visual ideas. Use only supported claims for real products. If a room or product image is altered or generated, describe it as a concept where the result could be mistaken for an exact photograph or guaranteed outcome. Track material sources and claim status in `evidence` or project notes.
3. Choose the composition for the request: a product hero with callouts for ecommerce, a before/after or annotated view for interiors, or a message hierarchy and call to action for advertising. Keep the key object visible; avoid callouts crossing the object or each other.
4. Build a scene JSON using [the scene format](references/scene-format.md). Prefer supplied images. If image generation or editing is needed, use a tool available in the host environment; do not assume a particular vendor API or expose credentials in the scene.
5. Render with `node scripts/render.mjs --scene <scene.json> --out <directory>`. For editing and PNG export, run `node scripts/serve.mjs` and open the local preview. Inspect the actual render at target size; fix clipped text, weak contrast, inaccurate labels, and distorted product appearance.
6. Show the image and give the requested export first. Invite ordinary revisions such as changing a label, photo, or position. Offer the editable scene and source assets as optional handoff material for further editing; do not make JSON, local paths, or commands the main user instructions. Briefly identify source materials and any concept-only content.

## Tool fallback

The renderer has no package dependencies and produces SVG and HTML with Node.js. The browser editor exports PNG. If the host cannot execute scripts, still produce a valid scene JSON and explain which exports require a runtime; do not claim to have rendered or inspected an image that was not rendered.

For a runnable example, use [the LUMA 01 case](examples/luma-lamp.json). It depicts a fictional product and is not evidence for real product specifications.

Public examples and trial suggestions must use fictional or public information. Never pull a user's account details, chat history, private files, contacts, or local paths into an example visible to other users. Check images and attachments before sharing.
