const chinese = {
  "Project exceeds 60 MB. Remove a photo or export an image.": "项目超过 60 MB，请减少图片或直接导出成品图。",
  "How would you like to start?": "想从哪里开始？",
  "No product photo yet. Select a photo or try a fictional demo.": "还没收到产品照片。请选择一张照片，或先看看虚构演示。",
  "Choose my product photo": "选择我的产品照片",
  "View fictional demo": "查看虚构台灯演示",
  "Only the files you choose will be used. No folder searches.": "只使用你选定的文件，不搜索其他文件。",
  "Cancel task": "取消任务",
  "Task cancelled.": "任务已取消，当前项目已清空。",
  "Start with a new product": "换用新商品",
  "Real product": "真实商品",
  "I have verified all text and callouts on this image.": "我已核实图上的全部文字和标注。",
  "Choose a valid PNG, JPEG or WebP file up to 20 MB.": "请选择不超过 20 MB 的有效 PNG、JPEG 或 WebP 图片。",
  "Could not open the file. Please select it again.": "文件不存在、格式不受支持或无法读取。请重新选择。",
  "This project is fictional. Open the demo?": "这是虚构演示项目。确认打开演示吗？",
  "Replace the current project with the fictional demo?": "切换至虚构演示会清空当前项目。继续吗？",
  "Selecting a photo starts a clean product and clears the demo. Continue?": "换用商品照片将清空演示品牌、标注和全部演示内容。继续吗？",
  "Clear this project and start a new product?": "清空当前项目，换用新商品吗？",
  "Keep at least one image.": "请保留一张图片，或选择取消任务。",
  "Please enter the confirmed text or delete the blank layer.": "请填写已核实的文案，或删除空白图层。",
  "Review the text below the preview before exporting.": "导出前请在预览下方核对并确认文案。",
  "Verify the text and callouts again after changing them or replacing the photo.": "换图或修改图上文字、标注后，请重新核实。",
  "Choose a photo to leave the demo": "换成真实商品并清空演示",
  "Fictional demo · Not a real product": "虚构演示 · 非真实商品",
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
  "Project name (off canvas)": "项目名称（不入图）",
  "Saved only in the editable project.": "仅保存在可编辑项目中。",
  "+ Add a heading to the image": "+ 添加图上标题",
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
  "Overlapping or outside the canvas. Drag the image or reduce its size.": "图片重叠或超出画布。请拖动图片或调小尺寸。",
  "Drag inside the dashed box to position this layer. The guide is not exported.": "拖动虚线框内任意位置即可摆放，虚线不会导出。",
  "Overlapping or outside the canvas. Drag the box, shorten the text or reduce the font size.": "内容重叠或超出画布。请拖动虚线框、精简文案或调小字号。",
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
