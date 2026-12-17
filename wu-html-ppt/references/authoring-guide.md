# Authoring guide

> 结构借鉴 html-ppt-skill 的 `references/authoring-guide.md`，按 wu-html-ppt 的内置风格与单文件模板改写。

How to turn a user request ("make me a deck about X") into a finished
wu-html-ppt deck. Follow these steps in order.

## 1. Understand the deck

Before touching files, clarify:

1. **Audience** — 导师 / 同门 / 评审专家 / 产业界？
2. **Length** — 10 分钟快讲？20 分钟组会？45 分钟答辩？
3. **Language** — 中文为主（默认），中英混排？
4. **Format** — 现场投影 + 演讲者视图？还是导出 PDF / 截图？
5. **Tone** — 选风格 1–5，或提供视觉参考。

The audience + tone map to a theme; the length maps to slide count;
the format maps to whether you need `SPEAKER_NOTES`（现场讲必须写）。

## 2. Pick a theme

单文件模板提供五套风格。

| 预设 | 适用 | 特征 |
|---|---|---|
| 风格 1 · `zju` | 组会汇报、课题进展、文献分享（默认） | 白底点阵、圆角卡片 + 阴影、红橙双强调、浅橙结论条 |
| 风格 2 · `swiss` | 学术会议、对外报告、追求克制 | 直角、无阴影、1px 发丝线、单一 accent、字重 200/300 |
| 风格 3 · `seminar` | 图表与讲解同页的组会汇报 | 浅蓝灰画布、直角卡片、深蓝标题 |
| 风格 4 · Academic Paper (`paper`) | 文献分享、原图与实验结果 | 暖白底、衬线标题、细横线 |
| 风格 5 · Engineering Whiteprint (`whiteprint`) | 设备、工艺与参数对照 | 白底、深蓝线框、浅蓝表头 |

通过 `<html data-theme="zju">` 切换风格，页面内仍使用相同的卡片和版式结构。

## 3. Outline the deck

一份 20 分钟的组会汇报通常是：

```
封面 → 章节页 #1 → [2-4 正文页] → 章节页 #2 → [2-4 正文页] →
章节页 #3 → [2-4 正文页] → 结尾页
```

- 按讲解顺序从 `references/layouts.md` 选版式。一组连续对照页可沿用同一版式
- 每个章节页后面跟 2–4 页正文，不要一页一个章节
- 新汇报先给出可编辑的逐页稿，每页写明投屏文字、图表来源和读图顺序、口头补充及听众要记住的一点。请讲者直接修改，确认后再制作。已有逐页定稿或要求直接制作时，按现有材料推进

改现有汇报时，以讲者最新保存的 HTML 为底稿。

## 4. Scaffold the deck

`<SKILL_ROOT>` 指本 skill 的根目录。先建目录，再拷贝；按当前终端选一组：

```powershell
# PowerShell（Windows 默认终端）
New-Item -ItemType Directory -Force ./my-talk/style-assets, ./my-talk/figures/crop
Copy-Item <SKILL_ROOT>/assets/template.html ./my-talk/index.html
Copy-Item -Recurse -Force <SKILL_ROOT>/assets/style-assets/* ./my-talk/style-assets/
```

```bash
# bash / zsh
mkdir -p ./my-talk/style-assets ./my-talk/figures/crop
cp <SKILL_ROOT>/assets/template.html ./my-talk/index.html
cp -r <SKILL_ROOT>/assets/style-assets/. ./my-talk/style-assets/
```

PowerShell 里不要照搬 bash 写法（`mkdir -p a b` 报「找不到位置参数」，不带 `-Recurse` 的 `cp src/* dst/`
不拷 `fonts/` 里的文件，目标目录不存在时直接报错）。拷完确认 `style-assets/fonts/` 里有 woff2 文件。
这组命令只在新建的目录里执行一次：`index.html` 已存在时重新拷贝模板，会直接覆盖已经写好的 deck。

`template.html` 内联了引擎、主题和演讲者视图。制作时，图片和字体使用相对路径。
需要单文件交付时，按 [SKILL.md 第 6 步](../SKILL.md#step-6--交付)打包，再校验打包后的 HTML。

不要从空白文件手写 —— 模板里的引擎契约（`go()` / `slides` / `total` /
`handleKey` 让位 / `onSlideChange` 回调）是演讲者视图能工作的前提，
`validate-deck.mjs` 会逐项检查。

## 5. Author each slide

对大纲里的每一页：

1. 从 `references/layouts.md` 复制对应版式的 `<div class="body">…</div>` 片段
2. 粘进 `<!-- SLIDES_HERE -->` 区间，包一个 `<section class="slide top" …>`
3. 填 `data-slide-id`（唯一）、`data-title`、`data-layout`
4. 换成真实内容，**保持 class 结构不变**
5. 在 `SPEAKER_NOTES` 数组里加一条，`id` 与 `data-slide-id` 一致

### 内容页不能大量留白

组会汇报最常见的失败是「内容页大片留白」。**不要求单页字数**，要求的是页面看起来是满的：

- 内容页的栅格容器必须写 `style="flex:1;min-height:0"`，让卡片 / 图片拉伸填满内容区
- 卡片内容少：`ul.tick` 加 `.fill` 让要点均匀撑满卡片，字号提到 28–30px；卡片底部用 `.keybar` 收口
  （不要给这个 keybar 加 `.to-bottom`，会让列表撑不开 —— 详见 `references/layouts.md` 开头「三招」）
- 裸露画布 > 32% 或纵向空白带 > 360px 时，优先增大字号 / 拉伸容器，再考虑补要点或换图文版式
- 每页一句 `.conclusion` 结论条
- 交付前跑 `validate-deck.mjs --measure`，两项留白指标都会被报警

同一类内容有多个候选版式时可以随机选（对照 → duo / pros-cons / table；流程 → seq / process / timeline），
让不同 deck 的版式组合不一样；不要连续两页用同一个版式。

### 品牌与校训

模板已经处理好了，不要每页手写：

- `.brand`（空 div）→ CSS 贴右上角 logo
- `.pg`（空 div）→ CSS 计数器出页码
- 默认左下角留空，可按需要用 `.slide::after` 添加自定义署名。

封面 / 结尾页加 `class="no-chrome"` 隐藏这三样。

## 6. Add animations sparingly

模板自带一套克制的入场动效（标题上浮、标题线擦入、`.body` 子元素错峰上浮、
章节巨数与封面标题缓入）。**不要额外引入动效库。**

需要更多效果时读 `references/animation-patterns.md`，但遵守：

- 每页最多一个强调动效，其余保持平静
- 动效不得遮挡文字、不得改变最终版式（动效结束后必须回到 `transform:none`）
- 投影 / 录屏场景按 `B` 关掉全部动效（低功耗模式），所以动效不能承载信息

## 7. Chinese + English decks

- 字体已在模板里 import：Noto Sans SC（中文）、PT Serif（英文数字 / 图注）、
  Archivo Black（章节巨数）、Ma Shan Zheng（校训）、Inter（swiss 主题全程）
- 字体兜底：`assets/style-assets/fonts/fonts-local.css` 已随模板链接，打包了 Archivo Black / PT Serif 的
  woff2（79 KB），国内网络不稳时章节巨数和英文衬线不走样；中文要离线时按该目录 README 补 woff2 并取消注释
- `<html lang="zh-CN">` 已设好
- 中英混排标题：`<h2 class="title-h2">双栏对照：<span class="sub">两种机制</span></h2>`，
  `.sub` 用强调色，不要另起一行
- 英文术语保持原样不翻译（Autoregressive Tax、Bayesian Game 等）

## 8. Review in-browser

双击 `index.html`，用 ← → 逐页走一遍：

- **Esc** — 总览宫格，检查有没有版式异常
- **E** — 行内编辑模式，直接改文字
- **Ctrl+S** — 导出改好的 HTML
- **B** — 关掉动效（投影前确认版面不依赖动效）
- **P** — 进演讲模式，检查备注、预览、观众屏同步
- **F** — 全屏

## 9. Validate & screenshot

```bash
# 静态校验（零依赖，秒出）
node <SKILL_ROOT>/scripts/validate-deck.mjs ./my-talk/index.html

# 渲染测量 + 逐页截图（需 npm i -D playwright）
node <SKILL_ROOT>/scripts/validate-deck.mjs ./my-talk/index.html --measure --shots out/shots

# 换主题复测
node <SKILL_ROOT>/scripts/validate-deck.mjs ./my-talk/index.html --measure --theme swiss
```

不加 `--measure` 只做静态检查。指定 `--measure` 后，如果 Playwright 无法加载或浏览器启动失败，脚本会报告“渲染未执行”并返回退出码 1。修复环境后需重新测量。
渲染测量前会自动开低功耗模式，跳过入场动效，采样的是最终版式。
有 error 必须修完再交付，warning 逐条判断。

## 9b. Export PDF（需要时）

```bash
# Python 版：playwright + 系统 Edge / Chrome 即可，不用额外下载浏览器
python <SKILL_ROOT>/scripts/export_pdf.py ./my-talk/index.html --out slides.pdf --theme zju

# 顺便出每页 PNG（贴 Word / 飞书用）
python <SKILL_ROOT>/scripts/export_pdf.py ./my-talk/index.html --shots out/png

# Node 版（需 npm i -D playwright）
node <SKILL_ROOT>/scripts/export-pdf.mjs ./my-talk/index.html --out slides.pdf
```

每页一张 1920×1080。脚本先开低功耗再 `page.pdf()`，否则入场动效的 `animation-fill-mode: both`
会让内容以 `opacity:0` 进 PDF。Python 版会用 pymupdf 核对页数。

## 10. What to NOT do

- 不要从空白文件手写 HTML。
- 不要在 slide 标记里写死十六进制颜色。用 CSS 变量 / 语义 class（`.em-red` / `.em-blue` / `.em-org`）。
- 不要引入动效框架。模板自带的 CSS 已经够用。
- 不要为了塞内容去删模板的 chrome 元素（`#progressFill` / `#nav-fb` / `#ppt-presenter-btn` / `#overview-grid` / `#editToggle` / `#editHotzone`），引擎依赖它们。
- 不要用 `display:none` 切页。模板用 `visibility` + `opacity`，`display:none` 会破坏打印和 iframe 预览。
- 不要把只给讲者看的文字写在页面上。「这一页的重点是…」「备注：这里提一下 X」这类内容必须放进 `SPEAKER_NOTES` 的 `talk[]`，页面只放观众该读到的内容。
- 不要改 `assets/presenter/` 下的文件 —— 模板已内联它们，改了不会生效。要改就改 `template.html`。

## Troubleshooting

- **换主题后颜色没变**：确认改的是 `<html data-theme>`，不是 `<body>`；`validate-deck.mjs` 会报「缺少 data-theme」。
- **字体回退成系统字体**：Google Fonts 被墙或离线。Archivo Black / PT Serif 已有本地兜底
  （`style-assets/fonts/`）；中文需离线时按该目录 README 补 woff2。不要在 slide 里写 `font-family`。
- **PDF 里页面是空白 / 只有背景**：导出前没开低功耗，入场动效停在 `opacity:0`。用 `scripts/export_pdf.py`，
  它会先调 `window.__setLowPowerMode(true,{persist:false})` 再打印。
- **PDF 里内容页缩在上半页、下面空一截**：deck 的 `@media print` 把 `.slide` 改成了 `display:block`。
  `.body{flex:1}` 靠 `.slide` 的 flex 列撑满，打印时必须保持 `display:flex !important`（模板默认如此，不要覆盖）；
  静态校验会对此报警。
- **卡片里的内容被切掉一截**：`.body` / `.card` 都是 `overflow:hidden`，`--measure` 会报
  「内容被 .body 裁掉 N px」。压缩间距 / 字号或拆页，不要靠隐藏溢出来「修」。
- **`.keybar` 里的 `<em>` 被拆成独立一列**：`.keybar` 是 `display:flex`，内容必须包一层 `<span class="kb">`。
- **内容被裁掉**：跑 `--measure`，会报出溢出元素和像素数。优先压缩间距 / 字号，不要删内容。
- **页面很空但没报错**：跑 `--measure`，看「裸露画布」列。超过 32% 就补内容或让容器拉伸。
- **演讲者模式打不开观众屏**：浏览器拦截弹窗。点「重新打开观众屏」，或在地址栏允许弹窗。
- **预览 iframe 不跟随翻页**：确认 `go()` 末尾调用了 `window.__pptPresenter?.onSlideChange(idx)`。
