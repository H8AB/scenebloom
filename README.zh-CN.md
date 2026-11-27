# SceneBloom

## 先这样用

告诉我你要介绍什么产品、准备发在哪里，再给我产品照片和确认过的卖点。比如：“这款台灯准备上架，帮我做张顾客一眼看懂亮点的商品图。”没有照片也可以先看一张明确标注为虚构案例的演示图。

我会先展示图片。想调整时，直接说“标题换成……”“第二个标注改成……”“把产品放大一点”。编辑器里可以点选文字和标注、拖动位置，最后点“下载图片”。

需要交给设计师继续改时，可在“更多选项”里保存可编辑项目或导出 SVG。普通使用无需碰 JSON、命令行或本机文件路径。

请只上传你有权使用的照片。公开演示使用虚构素材；真实商品的规格与功能需要你确认。

[English](README.md) · **简体中文**

用一张场景图讲清楚产品怎么用、有哪些特点。给 SceneBloom（映景）一张产品照片和一份卖点清单，它会把产品、使用环境和功能说明编排在同一张图中。你可以拖动标注、修改文案，再导出商品功能图、装修方案图或广告图。

![虚构台灯 LUMA 01 的功能展示案例](examples/luma-lamp.zh-CN.png)

> 上图是虚构产品的演示。真实商品的功能、尺寸、效果和素材使用权需要由使用者核实。

## 本地编辑器与文件导出（进阶）

下载并解压[最新技能包](https://github.com/H8AB/scenebloom/releases/latest/download/scenebloom.zip)。本地编辑器需要 Node.js 20 或更新版本，没有第三方运行依赖。

```bash
cd scenebloom
npm run preview
```

打开终端显示的 `http://127.0.0.1:4173`。中文浏览器会默认显示简体中文，也可在右上角切换语言。编辑器会先展示案例；点击文字或标注就能修改，在画布上拖动调整位置，完成后点“下载图片”。需要与设计师协作时，再到“更多选项”保存可编辑项目或导出 SVG。网页需要通过 HTTP 打开，不能直接以 `file://` 打开。

命令行生成可独立查看的 SVG 和 HTML：

```bash
node scripts/render.mjs --scene examples/luma-lamp.zh-CN.json --out demo-output
```

输出在 `demo-output/luma-lamp.zh-CN.svg` 和 `demo-output/luma-lamp.zh-CN.html`。命令行会把工作目录内的本地图片嵌入导出文件；PNG 在浏览器编辑器中导出。

## 在智能体中安装

完整复制本仓库文件夹，保留 `SKILL.md`、`src/`、`scripts/`、`references/` 和案例素材。各平台的技能发现或上传入口不同：

- **Codex**：将文件夹放入项目的 `.agents/skills/scenebloom/`，或用户级 `~/.agents/skills/scenebloom/`。参考 [Codex 技能说明](https://developers.openai.com/plugins/concepts/skills)。
- **Claude Code**：将文件夹放入 `.claude/skills/scenebloom/` 或 `~/.claude/skills/scenebloom/`。参考 [Claude Code 技能说明](https://code.claude.com/docs/en/skills)。
- **WorkBuddy**：通过技能页上传整个文件夹或 ZIP。参考 [WorkBuddy 技能说明](https://free-plat-test.qcloudcdn.com/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market)。
- **Claude 网页端 / ChatGPT 网页端**：在账号支持自定义技能时，上传以 `scenebloom/` 为顶层目录的 ZIP；具体可用性以账号和工作区设置为准。参考 [Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude) 与 [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) 帮助文档。

安装后可以从 **Show My Product** 开始，把产品资料和展示要求一起发给智能体。

> Show My Product — 用 SceneBloom 为这款台灯做一张 1200 × 1200 的商品展示图。请把三项已核实的功能标在对应位置，并导出可编辑的原稿和 PNG。

## 接入自己的 AI 网页应用

网页应用的 AI 层负责收集产品资料并生成符合 [场景格式](references/scene-format.md) 的 JSON；本项目负责验证、预览和导出。网页不会仅凭放入 `SKILL.md` 就自动调用智能体。前端可直接复用 `src/scene.mjs` 与 `src/render.mjs`：

```js
import { validateScene } from './src/scene.mjs';
import { renderSvg } from './src/render.mjs';

const errors = validateScene(scene);
if (errors.length) throw new Error(errors.join('\n'));
const svg = renderSvg(scene);
```

在生产环境中应对上传文件做大小和类型限制，并在服务端检查 AI 生成的 JSON。外部图片如不允许跨域读取，浏览器导出 PNG 时会提示图片读取失败；可改为上传本地素材或由应用后端提供可访问的图片。

## 案例：LUMA 01 概念台灯

[案例说明](examples/luma-lamp.zh-CN.md) · [可编辑 JSON](examples/luma-lamp.zh-CN.json) · [案例 PNG](examples/luma-lamp.zh-CN.png) · [渲染 SVG](examples/luma-lamp.zh-CN-rendered.svg) · [原始矢量素材](assets/luma-lamp.svg)

案例展示了品牌标题、主产品画面、三处功能标注、英文页脚和“概念演示”提示。它用于验证中文排版、层级、标注连线、图片嵌入和浏览器导出。素材和产品信息均为本项目原创的虚构内容。

## 项目结构

- `SKILL.md`：供智能体调用的工作流。
- `references/scene-format.md`：场景 JSON 结构。
- `src/`：验证和渲染核心，Node.js 与浏览器共用。
- `web/`：静态编辑器，可直接部署为静态网页。
- `scripts/`：命令行渲染和本地预览服务。
- `examples/`、`assets/`：可复现案例。

运行 `npm test` 检查场景验证和渲染关键行为。发布前建议在目标平台用真实素材再跑一次完整流程。

## 当前范围

目前提供二维场景编排、图片叠放、文字和功能标注。它不内置图像生成模型，也不自动验证商品参数；装修照片的真实感改造需要由宿主环境中的图像编辑工具完成，再将结果导入场景。对真实商品，不应把概念效果当作实际拍摄或性能证明。

许可证：[MIT](LICENSE)。欢迎通过 Issue 提交适配问题或案例需求，通过 Pull Request 改进模板和编辑器。
