# Scene format v1

The scene JSON is the editable source. Set the optional `language` field to the language of the content (for example, `en` or `zh-CN`). HTML exports use English when the field is omitted. `version` must be `1`; `canvas.width` and `canvas.height` are pixels from 200 to 6000; `canvas.background` is `#RRGGBB`. `title`, `description`, `scenario`, and `evidence` describe the scene and its factual basis. `elements` is an ordered array, back to front. Each element needs a unique lowercase slug `id`, `type`, `x`, and `y`.

Supported element types:

- `text`: `text`, `fontSize`, optional `weight`, `color`, `letterSpacing`, `align` (`start`, `middle`, `end`). Newlines are supported.
- `image`: `src`, `width`, `height`, optional `shadow`. `src` can be a relative PNG/JPEG/WebP/SVG path, HTTPS URL, or base64 image data URL. The Node renderer embeds local images in exported files. The browser editor embeds images on export.
- `rect` and `ellipse`: `width`, `height`, `fill`; rectangles also accept `radius`.
- `line`: `x2`, `y2`, optional `stroke`, `strokeWidth`.
- `callout`: `text`, `targetX`, `targetY`, optional `width`, `height`, `fontSize`, `fill`, `color`, `stroke`. The target point marks the feature; `x` and `y` position the label box.

All colors use six-digit hex notation. Use image assets near the JSON file and relative paths so the project stays portable. Keep all visual assertions supportable by the product's supplied facts; the renderer cannot verify claims itself.

Example:

```json
{
  "version": 1,
  "title": "Example product",
  "description": "Product feature overview",
  "scenario": "ecommerce",
  "evidence": "Feature list supplied by the product owner",
  "canvas": { "width": 1200, "height": 1200, "background": "#F4F0E8" },
  "elements": [
    { "id": "headline", "type": "text", "x": 80, "y": 120, "text": "Key message", "fontSize": 64, "color": "#173B34" }
  ]
}
```
