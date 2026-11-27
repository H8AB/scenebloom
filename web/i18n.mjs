const chinese = {
  "Scene editor": "场景编辑器",
  SceneBloom: "图见其用",
  "Download image": "下载图片",
  "More options": "更多选项",
  "Open editable project": "打开可编辑项目",
  "Save editable project": "保存可编辑项目",
  "Click text or labels in the picture to edit them. Drag anything to move it.":
    "点选图片中的文字或标注即可修改，拖动可调整位置。",
  "Edit selected item": "修改选中内容",
  "Replace image": "替换图片",
  "Image replaced.": "图片已替换",
  "Fine positioning": "精细调整位置与尺寸",
  "Reset example": "重置案例",
  "Import JSON": "导入 JSON",
  "Save JSON": "保存 JSON",
  "Export SVG": "导出 SVG",
  "Export PNG": "导出 PNG",
  Canvas: "场景画布",
  "Scene title": "标题",
  "Aspect ratio": "画幅",
  "1:1 · Product listing": "1:1 · 商品主图",
  "4:5 · Social ad": "4:5 · 社交广告",
  "16:9 · Banner": "16:9 · 横幅",
  Background: "背景色",
  Layers: "图片内容",
  "+ Text": "+ 文本",
  "+ Callout": "+ 标注",
  "+ Image": "+ 图片",
  Preview: "实时预览",
  "Select an element and drag to move it.": "点击元素选择，拖动调整位置",
  Properties: "修改内容",
  "Select an element on the canvas or in the layer list.":
    "点选图片中的内容，就可以在这里修改。",
  "No element selected": "尚未选择元素",
  "Source notes": "内容核对",
  "Check feature claims, specifications and image permissions before publishing.":
    "使用真实商品时，请核对每项功能、规格和素材使用权。",
  Text: "文案",
  "X position": "X 坐标",
  "Y position": "Y 坐标",
  Width: "宽度",
  Height: "高度",
  "Font size": "字号",
  "Target X": "指向 X",
  "Target Y": "指向 Y",
  "Text color": "文字颜色",
  Fill: "填充颜色",
  "Delete element": "删除元素",
  "Could not load the example.": "案例加载失败",
  "Example loaded.": "已载入示例场景",
  "Scene imported.": "已导入场景",
  "Could not read image": "无法读取图片",
  "SVG exported.": "SVG 已导出",
  "Could not render the image.": "图片渲染失败",
  "PNG export failed.": "PNG 导出失败",
  "PNG exported.": "PNG 已导出",
  "New text": "新文本",
  "Key feature": "功能亮点",
  Language: "语言",
  "SceneBloom · Scene editor": "图见其用 · 编辑器",
  text: "文本",
  image: "图片",
  callout: "标注",
  rect: "矩形",
  ellipse: "椭圆",
  line: "直线",
};

export function preferredLanguage() {
  try {
    const saved = localStorage.getItem("scenebloom.language");
    if (saved === "zh-CN" || saved === "en") return saved;
  } catch {
    // Browser language remains a useful default when storage is unavailable.
  }
  return navigator.language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

export function rememberLanguage(language) {
  try {
    localStorage.setItem("scenebloom.language", language);
  } catch {
    // Language selection still works when browser storage is unavailable.
  }
}

export function translate(english, language) {
  return language === "zh-CN" ? (chinese[english] ?? english) : english;
}
