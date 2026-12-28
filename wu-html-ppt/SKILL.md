---
name: wu-html-ppt
description: 生成可打包为单文件的 HTML 横向翻页 PPT，面向学术组会汇报、文献分享、课题进展、答辩。提供五套可切换风格，涵盖圆角卡片、瑞士网格、浅蓝灰卡片、学术论文与工程白图。自带完整演讲者视图（双窗口、当前页/下一页预览、宫格选页、备注编辑、计时、激光笔/圈选、观众屏黑白屏/冻结、三重同步、演前检查）。当用户需要做组会 PPT、文献汇报、课题进展汇报、学术答辩、网页 PPT，或提到"组会风格"、"瑞士风 PPT"、"Swiss Style"、"演讲者模式"时使用。
---

# wu-html-ppt

> 本 skill 由三个开源 skill 融合而成，架构与文档大量借鉴原文：
> **html-ppt-skill**（token/主题分离、写作流程）、**guizang-ppt-skill**（演讲者视图全部实现、质量检查清单）、
> **frontend-slides**（固定 16:9 舞台、行内编辑、动效模式）。

## 这个 Skill 做什么

生成一份 HTML 横向翻页 PPT，1920×1080 固定舞台整体缩放，自带演讲者视图。
制作时图片和本地字体随素材目录存放。交付单个 HTML 时按第 6 步打包。提供五套可切换风格。

### 风格 1 · zju（默认）

- **白底 + `#EEECE1` 点阵**，浅蓝圆角卡片 + 淡阴影
- **主蓝 `#0B4189` / 强调红 `#C00000` / 分类橙 `#F79646`** 三色分工
- **浅橙结论条** `.conclusion`（`#FDEADA`）用于突出需要带走的结论
- **封面 / 章节页斜切色块 + 渐变巨数**，右上默认显示项目名
- 字体：Noto Sans SC（中文）+ PT Serif（英文数字）+ Archivo Black（章节巨数）+ Ma Shan Zheng（校训）
- 字体兜底：默认走 Google Fonts；`assets/style-assets/fonts/fonts-local.css` 已内联 Archivo Black / PT Serif 的
  woff2（79 KB），国内网络不稳时章节巨数和英文衬线不会走样。中文需离线时按该目录 README 自行补充
- 适合：组会汇报、文献分享、课题进展、开题 / 答辩

### 风格 2 · swiss

- **白底 `#fafaf8`，直角、无圆角、无阴影、1px 发丝线**
- **单一 accent**（只有主蓝，第二 / 第三强调色都指向主色）
- **字重阶梯 200 / 300 / 600**，全程无衬线（Inter + Noto Sans SC）
- 结论条变成上边框线 + 左对齐，章节巨数变成极细纯色
- 适合：学术会议、对外报告、追求克制

### 风格 3 · seminar

- 浅蓝灰画布、白色和淡蓝直角卡片、深蓝标题。标题下用细线分隔，正文用窄间距铺开图和文字。
- 章节页用深蓝底和居中标题。适合图、表和解说同页的组会汇报。
- 新汇报可直接在 `<html>` 上写 `data-theme="seminar"`。

### 风格 4 · Academic Paper（`paper`）

暖白底、深蓝衬线标题、细横线。正文和图表标签用清晰的无衬线字。适合文献分享、原图解读和实验结果。

### 风格 5 · Engineering Whiteprint（`whiteprint`）

纯白底、深蓝线框、浅蓝表头，尺寸和数值用容易对齐的字体。适合设备、工艺流程、结构与参数对照。

**风格**管配色、字体、边框和间距。**版式**管一页内卡片的位置、大小与跨列。风格 1 至 5 分别用 `zju`、`swiss`、`seminar`、`paper`、`whiteprint`，可共用同一版式。其他简洁学术风格的参考见 [版式库的风格参考](references/layouts.md#简洁学术风格参考)。

## 何时使用

- 用户要一份**能现场讲**的学术汇报（组会 / 文献分享 / 课题进展 / 答辩）
- 用户提到「组会风格」「瑞士风」「Swiss Style」「演讲者模式」
- 用户已有 PPT / PDF 素材，要转成网页版并保留品牌（logo、配色）
- 用户要「能自己改文字」的 PPT（E 键行内编辑，关联原文件后 Ctrl+S 直接保存）

**不适用**：需要 WebGL 背景、杂志感、人文分享类 → 用 guizang-ppt-skill；
需要 36 套主题任选 → 用 html-ppt-skill；需要 33 套 bold 模板 → 用 frontend-slides。

## 动手前必问

写任何 HTML 之前先确认（缺失会显著影响结构，不要靠猜）：

1. **讲多久** → 决定页数（10 分钟约 12 页，20 分钟约 23 页）
2. **给谁讲** → 导师 / 同门 / 评审专家 / 产业界，决定术语密度
3. **风格** → 风格 1 至 5，或用户给的视觉参考
4. **素材** → 有没有现成 PPT / PDF / 论文 / 图片路径
5. **要不要演讲者视图** → 要就必须写 `SPEAKER_NOTES`

如果用户已经给了大纲或素材，直接进入工作流，不要重复问。

## 工作流

### Step 0 · 读规范（必做）

**先 `Read` 这三个文件**，不要凭记忆写：

- `assets/template.html` —— 确认所有 class 都已定义（最常见的失败原因）
- `references/layouts.md` —— 版式代码片段 + 组件速查 + 配色字号表
- `references/checklist.md` —— 交付前逐条自查

### Step 1 · 与讲者确认逐页稿

新汇报先交一份可编辑的逐页内容草稿。每页写清屏幕上放什么、图表取自哪里及讲解顺序、口头要补什么、听众最后记住什么。页数、转场和建议时长按素材与听众调整。可用下面的结构：

```markdown
### P06｜团队博弈如何抑制错误累积
- 投屏文字：按角色拆分任务，并在交接时核验事实。
- 图表和读图顺序：原文图 2a，先看粉色任务节点，再看三个执行角色。
- 口头补充：收率误写的初稿怎样退回修订。
- 带走的一点：错误在传给下个角色前有机会被发现。
```

请讲者按习惯删页、调整顺序、直接改文案或标注意见，以确认后的逐页稿制作 HTML。已有逐页定稿或用户要求直接制作时，按现有材料推进；改现有汇报时以用户最新保存的 HTML 为底稿，只调整指定内容。

### Step 2 · 拷贝模板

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

PowerShell 里不要照搬 bash 写法：`mkdir -p a b` 会报「找不到位置参数」；不带 `-Recurse` 的 `cp src/* dst/`
不会拷 `fonts/` 里的文件；目标目录不存在时 `cp` 直接报错。所以要先建目录，再带 `-Recurse -Force` 拷贝。

这组命令只在新建的目录里执行一次：`index.html` 已存在时重新拷贝模板，会直接覆盖已经写好的 deck。

模板内联了引擎、主题和演讲者视图。预览时保留相对路径指定的品牌素材、图和字体。
不要从空白文件手写 —— 引擎契约是演讲者视图能工作的前提。

### Step 3 · 抽图（有论文 / PDF 素材时）

```bash
# 先看 PDF 里有什么
python <SKILL_ROOT>/scripts/extract-figures.py paper.pdf --list

# 整页渲染（内嵌图质量差时用）
python <SKILL_ROOT>/scripts/extract-figures.py paper.pdf --out figures --pages 3,5,7 --dpi 300

# 按裁剪框切子图（crop.json 格式见 references/crops.example.json）
python <SKILL_ROOT>/scripts/extract-figures.py --crops crop.json --src figures --out figures/crop
```

论文原图放 `.img-frame`（白底 + 淡阴影 + 圆角，`object-fit:contain` 不裁），
下面加 16px 灰色 `.img-cap` 图注。**不要重画论文图。**

### Step 4 · 填充内容

对大纲每一页：

1. 从 `references/layouts.md` 复制对应版式的 `<div class="body">…</div>` 片段
2. 粘进 `<!-- SLIDES_HERE -->` 区间，包一个 `<section class="slide top" …>`
3. 填 `data-slide-id`（唯一）、`data-title`、`data-layout`
4. 换成真实内容，**保持 class 结构不变**
5. 在 `SPEAKER_NOTES` 数组里加一条，`id` 与 `data-slide-id` 一致

**内容页不能大量留白**（组会汇报最常见的失败）。不要求单页字数，要求的是页面看起来是满的：

- 栅格容器写 `style="flex:1;min-height:0"`，让卡片 / 图片拉伸填满内容区
- 卡片内容少：`ul.tick` 加 `.fill` 让要点均匀撑满，并把字号提到 28–30px；底部用 `.keybar` 收口（详见 `references/layouts.md` 开头「三招」）
- 裸露画布超过 32% 或纵向空白带超过 360px，校验器会报警 —— 优先增大字号、拉伸容器，而不是硬凑字数
- 有明确的读数、判断或下一步时，可用 `.conclusion` 放在页底
- `.keybar` 内容必须包一层 `<span class="kb">`，否则 `<em>` 会被拆成独立列

按主图比例、内容之间的关系和讲解顺序选版式。同一组连续对照页可以沿用相同排布，方便听众对照。

### Step 5 · 校验（必做）

```bash
# 静态校验：零依赖，秒出
node <SKILL_ROOT>/scripts/validate-deck.mjs ./my-talk/index.html

# 渲染测量 + 逐页截图（需 npm i -D playwright）
node <SKILL_ROOT>/scripts/validate-deck.mjs ./my-talk/index.html --measure --shots out/shots

# 换主题复测
node <SKILL_ROOT>/scripts/validate-deck.mjs ./my-talk/index.html --measure --theme swiss
```

静态校验检查：`data-slide-id` 唯一性、备注与页面双向对应、chrome 元素与引擎符号、
`go()` 是否回调 `onSlideChange`、键盘是否让位给 `handleKey`、是否残留已移除的排练 /
自动翻页 token、本地资源是否存在、是否误用 `display:none` 切页、打印样式是否把 `.slide` 改成了 `display:block`（PDF 内容页会塌缩）、
**演讲者运行时契约**（`fitPresenterFrames` / 计时按钮文案 / `ppt-sync` / `ppt-reopen` / `__wuPptSync` 等 10 项，改模板时不能删）、
Web Font 来源（Google Fonts 或本地 `@font-face` 任一即可）。

渲染测量检查（测量前自动开低功耗，跳过入场动效）：元素裁切、**`.body` / `.card` 内部被 `overflow:hidden` 裁掉的内容**、
**裸露画布占比**（> 32% 报警）、**纵向连续空白带**（> 360px 报警）、行 / 列墨迹覆盖率、卡片重叠、同一块内的重复文字、标题不一致、已标记的跨页指标冲突、控制台错误。

**有 error 必须修完再交付。** 不加 `--measure` 只检查静态内容。指定后，如 Playwright 无法加载或浏览器启动失败，脚本会报告“渲染未执行”并返回退出码 1。只有显示“渲染检查通过”才可确认排版已测。

### Step 5b · 导出 PDF（需要时）

```bash
# Python 版：只要装了 playwright + 系统 Edge / Chrome（推荐，无需额外下载浏览器）
python <SKILL_ROOT>/scripts/export_pdf.py ./my-talk/index.html --out ./my-talk/slides.pdf --theme zju
python <SKILL_ROOT>/scripts/export_pdf.py ./my-talk/index.html --shots out/png   # 顺便出每页 PNG

# Node 版：需要 npm i -D playwright
node <SKILL_ROOT>/scripts/export-pdf.mjs ./my-talk/index.html --out slides.pdf --theme swiss
```

导出每页一张 1920×1080；脚本会先开低功耗再打印，避免入场动效把内容以 `opacity:0` 带进 PDF。
导出后抽查一张内容页：卡片应当和屏幕上一样撑满整页。如果缩在上半页，说明 deck 里的 `@media print`
把 `.slide` 改成了 `display:block` —— 模板里是 `display:flex !important`，不要覆盖。

### Step 6 · 交付

按 `references/checklist.md` 检查最终文件。交付一份可单独双击打开的 HTML 时，
先用打包脚本内嵌模板的本地图片、样式和字体，再对打包结果运行第 5 步的校验。

```bash
node <SKILL_ROOT>/scripts/pack-deck.mjs ./my-talk/index.html ./my-talk/演示稿.html
```

打包脚本接受模板中的本地 PNG、JPEG、WebP、AVIF、GIF、SVG 和 WOFF 字体。输出使用新文件名。
打包版使用已内嵌的字体和系统字体。来源链接仍可点击。
使用自定义在线媒体或字体前，先确认其在交付环境下的加载方式。

## 作者规则（重要）

- **不要从空白文件手写 HTML**，从 `assets/template.html` 复制。
- **不要在 slide 标记里写死十六进制颜色**。用 CSS 变量 / 语义 class（`.em-red` / `.em-blue` / `.em-org`）。
- **不要引入动效框架**。模板自带的入场交错动效已经够用。
- **不要删模板的 chrome 元素**（`#progressFill` / `#nav-fb` / `#ppt-presenter-btn` /
  `#overview-grid` / `#editToggle` / `#editHotzone`），引擎依赖它们。
- **不要用 `display:none` 切页**。模板用 `visibility` + `opacity`，`display:none` 会破坏打印和 iframe 预览。
- **不要把只给讲者看的文字写在页面上**。「这一页的重点是…」「备注：这里提一下 X」必须放进
  `SPEAKER_NOTES` 的 `talk[]`，页面只放观众该读到的内容。
- **不要改 `assets/presenter/` 下的文件** —— 模板已内联它们，改了不会生效。要改就改 `template.html`。
- **不要给 `.keybar` 里的内容省掉 `.kb` 包裹层**。
- 相邻页面按讲解关系选版式，连续对照页可以用同一种。
- **不要手写页码**。模板用 CSS 计数器，每页只放一个空的 `<div class="pg"></div>`。

## 图片

- 用 `scripts/extract-figures.py` 从 PDF 抽图 / 裁子图，不要靠 CSS 裁
- 容器用 `.img-frame`（`object-fit:contain` 不裁），需要撑满高度加 `.fill`
- 需要固定比例时用 CSS 变量 `style="--img-ratio:16/10"`，**不要用原图奇葩比例**
- 图注用 `.img-cap`（16px 灰色），放在 `.grid` 外面
- 自定义品牌素材可放在 `style-assets/`，并更新模板的 `.brand` 与封面容器。

## 键盘速查

| 键 | 行为 |
|---|---|
| `←` `→` `↑` `↓` `Space` `PageUp` `PageDown` | 翻页 |
| `Home` / `End` | 首页 / 尾页 |
| `Esc` | 总览宫格（deck 模式）/ 宫格（演讲者模式） |
| `E` | 编辑文字、字号、对齐和换行 |
| `Ctrl+S` | 保存到已关联的 HTML，首次可先关联原文件 |
| `B` | 低功耗模式（关掉全部动效，投影 / 录屏用） |
| `P` | 进入演讲模式 |
| `F` | 全屏 |
| `L` | 激光笔（演讲者模式） |
| `C` | 圈选（演讲者模式） |
| `X` | 清除标注 |
| `B` / `W` | 观众屏黑屏 / 白屏（演讲者模式） |
| `F` | 冻结 / 恢复观众屏（演讲者模式） |
| `?` | 快捷键说明（演讲者模式） |

鼠标移开 2.6 秒后 chrome 自动隐藏；屏幕右下角有翻页按钮（内嵌浏览器键盘失灵时的兜底）。

用 Edge 或 Chrome 打开 HTML，按 `E` 后点「关联原文件」，选中正在编辑的文件。按 `Ctrl+S` 允许写入后，改动直接保存在同一文件。重新打开时可再次关联。保存后再进入演讲模式，观众屏从硬盘读取已保存的内容。文件在打开后有外部更新时，核对新版后再改。「另存为」可保留当前修改或在当前浏览器无法写回时下载副本。

点底栏左侧的「收起」，即可隐藏文字、版式和文件操作，点「展开」恢复。收起后仍能编辑文字，按 `Ctrl+S` 可保存到已关联的文件。按钮上的橙色圆点表示有改动尚未写回原文件。

进入编辑模式后点选文本块，用「字−」「字＋」按 1 px 调整整块字号，或选择左对齐、居中、右对齐。按回车或点「插入换行」在光标处断行。「自动换行」清除当前块的手动断行并按宽度折行。标题、正文、图注、表格单元格及自定义 `data-editable` 文本均可编辑。调整后检查溢出，保存或另存为后重新打开核对。

按 `E` 后，组合版式可按当前页显示「栏宽」「主图」「右栏卡片」。可以改左右栏比例、把左侧主图移到通栏、暂时隐藏或恢复右栏其中一张卡。`data-editable` 可标记自定义文本块，`data-no-edit` 可保护图例等固定文字。


## 文件结构

```
wu-html-ppt/
├── SKILL.md
├── assets/
│   ├── template.html          ← 唯一真相源：引擎 + 主题 + 骨架 + 演讲者视图全内联
│   ├── style-assets/
│   │   └── fonts/              ← 本地字体兜底（fonts-local.css + 已打包的 woff2，见其 README）
│   └── presenter/             ← 移植源文件（已内联进 template.html，不要单独改）
│       ├── presenter.css
│       └── presenter.js
├── references/
│   ├── layouts.md             ← 20 种版式代码片段 + 组件速查 + 配色字号表
│   ├── authoring-guide.md     ← 从需求到成稿的完整流程
│   ├── presenter-mode.md      ← 演讲者视图与备注契约
│   ├── checklist.md           ← 质量检查清单
│   ├── animation-patterns.md  ← 动效模式参考
│   └── crops.example.json     ← 裁剪框配置示例
└── scripts/
    ├── validate-deck.mjs      ← 静态校验 + 可选渲染测量
    ├── pack-deck.mjs          ← 内嵌本地图片、CSS 和字体，打包单个 HTML
    ├── export-pdf.mjs         ← 导出 PDF（Node + playwright）
    ├── export_pdf.py          ← 导出 PDF（Python + 系统 Edge / Chrome）
    └── extract-figures.py     ← PDF 抽图 / 裁子图
```

## 资源文件导览

| 文件 | 何时读 |
|---|---|
| `assets/template.html` | **写任何一页之前必读**（确认 class 已定义） |
| `references/layouts.md` | 写每一页时（复制版式片段、查组件、查配色字号） |
| `references/authoring-guide.md` | 从需求到成稿的完整流程，含 troubleshooting |
| `references/presenter-mode.md` | 需要现场讲、写 `SPEAKER_NOTES`、改引擎时 |
| `references/checklist.md` | 交付前逐条自查 |
| `references/animation-patterns.md` | 需要额外动效时 |
| `references/crops.example.json` | 用 `extract-figures.py` 切子图时 |

## 设计原则

1. **清晰优先于炫技**。渐变、斜切光带、入场交错动效都可以用，但不得遮挡文字、
   不得改变最终版式、不得承载信息（按 `B` 关掉动效后页面必须依然完整）。
2. **内容页不能大量留白**。不要求字数，要求页面看起来是满的：容器拉伸 + `ul.tick.fill` + 适当放大字号，
   交付前看「裸露画布 ≤ 32%」「纵向空白带 ≤ 360px」。
3. **重点要突出**。关键数字用 `.metric` 或 `.em-red` 突出，结论条按内容需要添加。
4. **字体要清晰**。投影场景正文加粗（zju 700 / swiss 300 / seminar 500），最小字号 16px（图注）。
5. **换主题不改结构**。主题只管 CSS 变量，五套风格共用组件结构。
6. **演讲者视图是独立模块**，靠 `go()` / `slides` / `total` / `idx` / `handleKey` 让位 /
   `onSlideChange` 回调与引擎耦合。改引擎时不要破坏这些契约（见 `presenter-mode.md` 第 12 节）。
