// Work in SVG units so zoom and CSS scaling do not change the chosen slot.
// Measure the label, not the leader that connects it to the subject.
function bounds(node, layer) {
  if (layer.type === "callout") {
    const a = node.querySelector("rect").getBBox();
    const b = node.querySelector("text").getBBox();
    if (!b.width) return a;
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x, y, width: Math.max(a.x+a.width, b.x+b.width)-x,
      height: Math.max(a.y+a.height, b.y+b.height)-y };
  }
  if (layer.type === "text" && !layer.text.trim()) {
    // Reserve space without writing placeholder copy into a product.
    const size = layer.fontSize || 36;
    return { x: layer.x, y: layer.y-size, width: 4*size, height: 1.35*size };
  }
  return node.getBBox();
}

function intersects(a, b, gap = 0) {
  return a.x < b.x+b.width+gap && a.x+a.width+gap > b.x &&
         a.y < b.y+b.height+gap && a.y+a.height+gap > b.y;
}
export function conflict(box, canvas, obstacles) {
  return box.x < 0 || box.y < 0 || box.x+box.width > canvas.width ||
    box.y+box.height > canvas.height || obstacles.some(b => intersects(box, b));
}

export function findSlot(box, canvas, obstacles, pictures = []) {
  const unit = Math.min(canvas.width, canvas.height);
  const margin = Math.ceil(unit * 0.035), gap = Math.ceil(unit * 0.02);
  const right = canvas.width - margin - box.width;
  const bottom = canvas.height - margin - box.height;
  if (right < margin || bottom < margin) return null;

  // Try the default and positions alongside existing edges. Bound the search
  // on large imported projects. An unresolved collision gets a visible warning.
  const xs = new Set([Math.round(box.x), margin, Math.floor(right)]);
  const ys = new Set([Math.round(box.y), margin, Math.floor(bottom)]);
  for (const b of [...obstacles, ...pictures].slice(0, 40)) {
    xs.add(Math.ceil(b.x+b.width+gap)).add(Math.floor(b.x-box.width-gap));
    ys.add(Math.ceil(b.y+b.height+gap)).add(Math.floor(b.y-box.height-gap));
  }
  let best = null, score = Infinity;
  for (const x of xs) for (const y of ys) {
    if (x < margin || y < margin || x > right || y > bottom) continue;
    const distance = ((x-box.x)/canvas.width)**2 + 2*((y-box.y)/canvas.height)**2;
    if (distance >= score) continue;
    const candidate = {x,y,width:box.width,height:box.height};
    if (obstacles.some(b => intersects(candidate, b, gap))) continue;
    const cost = distance + (pictures.some(b => intersects(candidate, b)) ? 4 : 0);
    if (cost < score) {
      best = {dx: Math.round(x-box.x), dy: Math.round(y-box.y)};
      score = cost;
      if (score === 0) return best;
    }
  }
  return best;
}

export function measure(svg, scene, active) {
  const nodes = new Map(Array.from(svg.querySelectorAll("[data-element-id]"),
    node => [node.dataset.elementId, node]));
  const obstacles = [], pictures = [];
  const notice = svg.querySelector("[data-notice]");
  if (notice) obstacles.push(notice.getBBox());
  const primary = scene.elements.find(e => e.type === "image");
  for (const e of scene.elements) {
    if (e === active) continue;
    if (["text", "callout", "line"].includes(e.type))
      obstacles.push(bounds(nodes.get(e.id), e));
    // A full-size product photo is a backdrop, not an exclusion zone.
    if (e.type === "image") {
      if (e !== primary) obstacles.push(nodes.get(e.id).getBBox());
      else if (e.width*e.height < scene.canvas.width*scene.canvas.height*0.65)
        pictures.push(nodes.get(e.id).getBBox());
    }
  }
  const node = nodes.get(active.id);
  return { node, box: bounds(node, active), obstacles, pictures };
}

// The exported SVG is independently rendered from the scene. This outline
// exists only in the preview. Its transparent interior is a drag target.
export function outline(node, box, warning) {
  const rect = document.createElementNS(node.namespaceURI, "rect");
  const attrs = {
    "data-editor-guide": "", "aria-hidden": "true", "pointer-events": "all",
    x: box.x-8, y: box.y-6, width: box.width+16, height: box.height+12,
    rx: 9, fill: "none", stroke: warning ? "#b63d13" : "#08705d",
    "vector-effect": "non-scaling-stroke", "stroke-dasharray": "5 3", "stroke-width": 1.6,
  };
  for (const [key, value] of Object.entries(attrs)) rect.setAttribute(key, value);
  if (node.localName === "image") {
    rect.setAttribute("pointer-events", "none");
    node.after(rect);
  } else node.append(rect);
}
