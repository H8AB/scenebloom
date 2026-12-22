# 场景与命令行 · 0.2.4

## 授权顺序

只在用户选择图片、明确打开项目或主动选择演示后调用制作工具。在聊天里，缺图时只询问并等待，不为探测附件而执行任何命令。以下示例使用虚构文件名，真实调用必须来自本次选择。禁止从工作区、项目内容、历史记录或猜测构造文件授权和事实确认。

命令行使用 Node.js 20 或更新版本。返回一行 JSON。无附件参数时返回 `waiting`，`--cancel` 优先返回 `cancelled`，二者都不读场景或图片、不写入。失败返回 `blocked`，退出码为 2，重新询问用户。成功返回 `rendered`。输出使用新文件名且不覆盖已有文件。取消已启动的进程需由宿主负责。

## 真实商品

授权与场景内容分开传入。每项 `--asset 名称=具体文件` 只能指向一个明确选中的本地 PNG、JPEG 或 WebP 文件，最大 20 MB。拒绝末级符号链接。不能传文件夹、网址或通配模式。单图纯排版示例使用已指定的 front.png，不附加任何商品卖点。

```sh
node scripts/render.mjs --asset front=front.png --out photo-result
```

自定义布局使用 `--scene` 指定本次项目 JSON，图片引用形如 `asset:front`。所有引用和授权名称必须完全匹配。图上文字（包括标题图层）和标注需逐条用独立的 `--fact` 传入用户已确认的原文，禁止从项目自动复制或自动确认。无卖点时移除相应文字层。以下样例假定用户已确认“绿色”。

```json
{
  "version": 1,
  "mode": "product",
  "language": "zh-CN",
  "scenario": "ecommerce",
  "canvas": {"width": 1200, "height": 1200, "background": "#FFFFFF"},
  "elements": [
    {"id":"photo","type":"image","x":60,"y":60,"width":1080,"height":1080,"src":"asset:front"},
    {"id":"feature","type":"text","x":510,"y":650,"fontSize":70,"text":"绿色"}
  ]
}
```

```sh
node scripts/render.mjs --scene product.json --asset front=front.png --fact '绿色' --out product-result
```

用户主动选择编辑器保存的自包含商品项目时，可单独使用 `--project selected.json` 搭配 `--out` 和本次确认的 `--fact`。只用项目中内嵌的光栅图，不追踪外部文件、远程地址和 SVG。项目上限 60 MB。JSON 内部的确认声明无效。选择项目意味着授权该文件中内嵌的图片。不要把用户的敏感内容传入命令行、公开示例或日志。

## 虚构演示

用户明确选择后，使用 `node scripts/render.mjs --demo zh-CN --out demo-result`。英文使用 `--demo en`。只允许包内固定插画，禁止传入商品附件或事实参数。显式打开已编辑的演示项目时，加上 `--scene selected-demo.json`。演示标识由渲染器在最上层单独绘制，不属于可编辑元素。不要将演示改名或换图后用作商品项目。

## 字段

- `title` 是编辑器的项目名称，`description` 是项目说明。两者只保留在可编辑 JSON 中，不进入图像、网页标题、无障碍标签或文件名，不参与卖点核实。旧项目仍可读取这些字段。对外分享 JSON 前检查项目名称和说明。
- 需要可见标题时，在 `elements` 中创建 `type: "text"` 的图层。SVG 的无障碍描述取自图中文字和标注。项目改名不影响确认，任何图层文案改动都要重新确认。

- 场景格式版本 `version` 为 1，与技能版本分开。必须指定 `mode` 为 `product` 或 `demo`，以及至少一张对应模式的图片。旧版缺少模式的项目请重新选图。
- `canvas` 的宽和高是 200 至 6000 像素，颜色为六位十六进制。`language` 可用 `zh-CN` 或 `en`。来源说明 `evidence` 不能作为授权或核验依据。
- `elements` 从后向前绘制。每层有唯一小写 `id`、类型 `type` 和数值坐标 `x`、`y`。图片 `image` 必须提供宽高和来源。文字 `text` 需要文案和字号，标注 `callout` 需要文案和 `targetX`、`targetY`。矩形与椭圆使用宽高，直线使用 `x2`、`y2`。
- 预览允许有明显待确认标记的草稿。使用正式导出接口时，确认状态须独立于项目传入。程序只比对文字是否一致，核实事实和提供授权由用户及宿主负责。
