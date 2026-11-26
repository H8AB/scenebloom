# SceneBloom

**English** · [简体中文](README.zh-CN.md)

SceneBloom turns a product photo and a feature list into an editable graphic. Use callouts to point out a touch control on a lamp, label materials in a room concept, or lay out a product ad. Move the labels, revise the copy, then export an image or keep the JSON to edit later.

![LUMA 01 concept lamp with a diffusing shade, three light levels and a touch dimmer](examples/luma-lamp.png)

[Download the skill](https://github.com/H8AB/scenebloom/releases/latest/download/scenebloom.zip) · [Explore the lamp example](examples/luma-lamp.md)

## Try the editor

Download and unzip the skill, then run the following from the directory containing `scenebloom/`. The editor needs Node.js 20 or later and uses no third-party runtime packages.

```sh
cd scenebloom
npm run preview
```

Open the local address printed in the terminal. Select a label on the lamp or in the layer list, edit its text, then drag it into position. **Save JSON** keeps the editable scene. **Export PNG** produces a raster image at the canvas dimensions, and **Export SVG** preserves vector text and shapes.

The editor opens in English on first use. Choose **简体中文** from the language menu for the Chinese interface and sample. The editor remembers your choice in this browser. Changing the interface language preserves the text and layout of imported or edited scenes.

## Install in an AI assistant

Use the complete `scenebloom/` folder, including its scripts and assets.

- **Codex.** Copy the folder into `.agents/skills/` in a project or `~/.agents/skills/` for personal use. [Codex skills](https://developers.openai.com/plugins/concepts/skills)
- **Claude Code.** Copy the folder into `.claude/skills/` in a project or `~/.claude/skills/` for personal use. [Claude Code skills](https://code.claude.com/docs/en/skills)
- **WorkBuddy.** Open the Skills panel and import the skill package. [WorkBuddy skills](https://free-plat-test.qcloudcdn.com/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market)
- **Claude or ChatGPT on the web.** Upload the release ZIP if custom skills are enabled for your account or workspace. [Claude instructions](https://support.claude.com/en/articles/12512180-use-skills-in-claude) · [ChatGPT instructions](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)

Attach a photo and try this prompt:

> Show My Product. Use SceneBloom to make a 1200 × 1200 feature graphic for this lamp. Mark the shade and touch control using the supplied specifications. Deliver the editable JSON and a PNG.

## Render from the command line

```sh
node scripts/render.mjs --scene examples/luma-lamp.json --out demo-output
```

Open `demo-output/luma-lamp.html` in a browser or use `demo-output/luma-lamp.svg` in a design tool. The renderer embeds local image assets from the working directory. For browser exports, use local uploads or image URLs that allow cross-origin access.

## Use SceneBloom in a web app

Have your AI application produce a scene in the [JSON scene format](references/scene-format.md). Validate it and pass it to the same renderer the editor uses.

```js
import { validateScene } from './src/scene.mjs';
import { renderSvg } from './src/render.mjs';

const errors = validateScene(scene);
if (errors.length) throw new Error(errors.join('\n'));
const svg = renderSvg(scene);
```

SceneBloom composes supplied photos, illustrations, text and callouts in 2D. For a photorealistic room makeover, create the concept image with your own image tool and bring it into the scene. Use verified claims and licensed assets for real listings.

Run `npm test` to check the scene validator and renderer. Distributed under the [MIT License](LICENSE).
