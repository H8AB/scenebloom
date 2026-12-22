# SceneBloom · 0.2.4

[简体中文](README.zh-CN.md) · [Fictional lamp example](examples/luma-lamp.md) · [Scene and CLI guide](references/scene-format.md)

Create an editable product graphic from photos you select and facts you confirm. Ask first if the attachment is missing. Wait for a choice without searching folders, looking for substitutes or starting a demo.

## Choose how to start

- Select a PNG, JPEG or WebP product photo up to 20 MB. Confirm product copy before exporting. A photo-only layout needs no claims. Edit a label, replace an image or reopen a project to review the copy again.
- Choose the fictional lamp demo explicitly to try the editor. Its visible notice remains on the preview and exports. Selecting a real photo from the demo starts a clean product after confirmation. No sample brand or claims carry over.
- Cancel to clear the editor. Completed downloads remain with you.

## Project name and visible text

The project name is saved only in editable JSON. Renaming a project leaves approval unchanged. Use **+ Add a heading to the image**, **+ Text** or **+ Callout** to create visible copy. Review any changed text before exporting. Check project names and notes before sharing editable files.

New headings, text, callouts and extra photos look for room around existing copy and the notice. Drag inside the dashed outline or enter coordinates to set the position. Editing text after manual placement keeps that position and prompts a new review for products. The outline stays in the editor. An orange outline warns about overlap or clipping. Check the photo, contrast and leader lines yourself.

## Local editor

Use Node.js 20 or newer. Run `node scripts/serve.mjs` from the skill directory and open the printed loopback address. Click labels and drag them into place. Download a PNG or use More options for SVG and editable JSON. Reopen embedded raster projects up to 60 MB. For older projects without a mode, select the original authorized photo again.

The editor does not fetch arbitrary project references. The host controls access before invocation. Review original image metadata and all visible text before sharing. Use only generic or fictional content for public examples.

Distributed under the [MIT License](LICENSE).
