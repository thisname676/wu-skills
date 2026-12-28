# 质量检查清单（Checklist）

> 通用条目提取自 guizang-ppt-skill 的 `references/checklist.md`（瑞士风专属条目 S01–S22 / IKB / ASCII 呼吸场等不适用，已剔除），
> 并按 wu-html-ppt 的五套风格与单文件模板改写。

---

## 🔴 P0 · 一定不能犯的错

### 0. 生成前必须通过的类名校验（最重要）

**现象**：直接照着 `references/layouts.md` 的骨架写新页，结果样式全部丢失——标题变成默认字重、
卡片没有底色、结论条不成条、图片堆到页面底部。

**根因**：模板 `<style>` 里没有这些类的定义，浏览器 fallback 到默认样式。

**做法**：

- **写任何一页之前，必须先 `Read` `assets/template.html`**，确认 layouts 里用到的类都已定义
- wu-html-ppt 用到的全部类名（模板里都有，不要自己造）：
  `slide / top / cover / section / no-chrome / titlebar / title-icon / p1 / p2 / title-h2 / sub / title-rule /
  body / grid / g2 / g3 / g4 / fill / card / card-white / card-h / card-p / to-bottom / tick /
  metric / plain / num / lab / seq / tag / keybar / kb / conclusion / formula / lab /
  t / dense / hl / k / img-frame / img-cap / em-red / em-blue / em-org /
  brand / pg / cover-photo / mask / cover-logo / cover-title / cover-line / cover-date / cover-who /
  sec-deco-tl / sec-deco-br / sec-num / sec-title / sec-line`
- 如果某个类确实缺了，**在模板的 `<style>` 里补上**，不要在每页 inline 重写
- 生成后打开浏览器，如果看到「卡片没有底色」或「结论条不是浅橙条」，几乎 100% 是这个问题

### 0-P. 演讲者模式必须可控、可恢复、备注不串页

**现象**：演讲者端已经翻页，观众屏仍停在上一页；观众窗口关闭后没有提示；页面重排后，
用户改过的讲稿跑到了另一页。

**做法**：

- 演讲入口只放在右上角控制区，显示 `P 演讲模式`（模板已放好，不要挪到别处或改成悬浮大按钮）
- 演讲者主体只做「左侧预览 + 右侧备注」两栏；当前页在上、下一页在下
- 两个预览 iframe 必须严格保持 `16:9`，容器不足时等比缩小并留边，不得裁切或拉伸
- 底栏固定为「左时间、中控制、右页码进度」；会话控制用「开始计时 / 继续计时 / 重置计时」明确动作名
- 翻页控制顺序固定为 `首页 / 上一页 / 下一页 / 尾页`；尾页时最后一个按钮变为「重新开始」
- `宫格` 放在当前页标题旁，打开时替换当前 / 下一页预览区；选中页面后回到预览
- 右侧卡片依次显示标题、本页目的和草稿备注
- 观众屏必须显示软件链路状态：`连接中 / 已同步 / 未同步 / 已冻结 / 未连接 / 弹窗被拦截`，并始终提供「重新打开观众屏」
- 临时新增页面没有对应备注时，界面 fallback 只显示 `—`，不显示「待补充」；校验器仍要报告页面 / 备注数量不一致
- 必须提供激光笔、圈选、清除、黑屏、白屏和冻结 / 恢复；标注坐标要归一化同步到观众屏
- 预览 iframe 只初次加载，翻页改用 `postMessage` 同步页码；尾页的下一页预览显示「演示结束」
- 退出演讲必须处理 `bye`：脚本打开的观众窗口自动关闭，无法自关时显示「演示已结束」；
  心跳超时必须显示「未连接」而不是永久停在「未同步」
- 演前检查必须覆盖观众屏、弹窗、全屏、字体、图片 / 视频和 16:9；同时明确提醒它不能检测物理线缆
- 每页必须有稳定、唯一的 `data-slide-id`；`SPEAKER_NOTES` 数量、顺序和 ID 必须逐页一致
- 备注本地编辑按页面 ID 保存；切页重置滚动位置并显示保存状态
- 浏览器只能确认观众页面是否同步，不能确认 HDMI / 投影线物理连接；现场仍要目视检查外接屏

**检查**：

```bash
node <SKILL_ROOT>/scripts/validate-deck.mjs path/to/index.html
```

浏览器里关闭观众窗口，确认状态变化；再点「重新打开观众屏」，确认它恢复到演讲者当前页。
再逐项实测宫格选页返回、计时、激光笔、圈选、清除、黑屏、白屏、冻结、设置面板和演前检查。
缩小浏览器窗口再检查一次：当前页与下一页仍上下排列，两个 iframe 的 `width / height` 仍约等于 `16 / 9`。

### 0-L. 检查组合版式的排布

打开实际投屏截图，确认跨列卡片完整显示，子网格每张卡的标题和正文都有足够高度，图表未因缩放失去辨识度。换风格后复查内边距以及文字和卡片边界。对照页可复用同一排布。

### 0-E. 检查直接保存与换行

在 Edge 或 Chrome 中关联一份测试 HTML。按 `E` 在正文框内回车，输入第二行后按 `Ctrl+S` 保存。重新打开同一路径，确认两行都在同一编辑框内，各显示一次。再在关联后从外部修改测试 HTML，确认页面提示文件已有更新，并保留磁盘上的新版。单独检查「另存为」下载的副本能正常打开。

- 未保存时按 `P`，先提示保存。保存后按 `P`，在观众窗口核对手改文字。

### 0-T. 检查标题、重复文字和指标

- 改标题后看 Esc 总览、演讲者宫格和备注区标题，测试保存、重开后能读到新版。
- 渲染测量会报告同一块内的重复文本、组合卡片重叠和 `data-check-metric` 值不一致。需要引用同一数值时，仅对口径完全相同的读数共用标记。
- 调整卡片位置或隐藏后，确认两侧不会互相遮挡，保存重开后排布正确。

### 0-D-3. 后验测量：先量超出和空白，再改版式

**现象**：一页只超出 20-30px，修的时候删掉大块内容，结果下方多出一大片空白；
或者标题与正文贴在一起，肉眼检查时容易漏。

**做法**：

- 生成后运行 `node <SKILL_ROOT>/scripts/validate-deck.mjs path/to/index.html --measure`
- 指定 `--measure` 后必须完成渲染测量。若显示“渲染未执行”或“渲染未完成”，请排查 Playwright 和浏览器环境后重试。测量项目如下（1920×1080，**测量前自动开低功耗**，不受入场动效干扰）：
  - **裁切检测**：量出每个元素超出画布多少 px，并指出问题元素和文字
  - **容器内裁切**：`.body` / `.card` 都是 `overflow:hidden`，量 `scrollHeight - clientHeight`，内容被切掉会直接报 error
  - **裸露画布占比**：量出直接看到页面背景的面积比例，这是「大量留白」的直接度量（阈值 32%）
  - **行 / 列墨迹覆盖率**：量出文字 + 图片覆盖了多少行、多少列
  - **最大纵向 / 横向空白带**：量出文字之间的最长连续空白（纵向 > 360px 报警 —— 卡片内部空着也算留白）

**Overflow 修正阶梯**：

- `1-40px` over：只做微调，上移内容组或收紧一个 gap / padding；不要删内容
- `40-90px` over：局部压缩 gap / padding 或降低一个模块高度；仍然优先保留内容
- `90-160px` over：轻微压标题或压缩一段正文，再考虑拆页
- `160px+` over：才考虑换更高容量版式、合并模块或删内容

**修完反查**：

- 如果「裸露画布」变大，说明修过头了；恢复部分间距、放大最后一块或把内容组向下回调
- 每轮只做一个档位的调整，重渲染后再跑 validator
- 不要靠肉眼先猜；超出、空白和留白先看测量值

### 1. 不要用 emoji 作图标

**现象**：用 emoji（🎯 💡 ✅）会立刻破坏学术汇报的格调。

**做法**：用 Lucide 图标库，CDN 方式引用：

```html
<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
...
<i data-lucide="target" class="ico-md"></i>
...
<script>lucide.createIcons();</script>
```

常用图标名：`target / palette / search-check / compass / share-2 / check-circle / x-circle / plus / arrow-right / grid-2x2 / network`

注意：模板自带的 `.title-icon`（双平行四边形）、`ul.tick` 的 ✓、`.seq` 序号块已经是图形化元素，不要再往里塞 emoji。

### 2. 图片不要裁，用 contain；需要局部就用 extract-figures.py

**现象**：用 `object-fit:cover` 撑图，会切掉论文原图的关键信息（比如坐标轴标签、图例）。

**做法**：

- 模板的 `.img-frame > img` 已预设 `object-fit:contain`，图片完整显示、四周留白 —— **不要改成 `cover`**
- 需要某张图的局部时，用脚本切子图，不要靠 CSS 裁：

```bash
python <SKILL_ROOT>/scripts/extract-figures.py paper.pdf --list
python <SKILL_ROOT>/scripts/extract-figures.py paper.pdf --out figures --pages 3,5,7 --dpi 300
python <SKILL_ROOT>/scripts/extract-figures.py --crops crop.json --src figures --out figures/crop
```

- 裁剪框坐标是源图像素，先 `--list` 或 `--out` 看整页图尺寸，再对着图量

### 3. 标题不能换行

**现象**：标题太长自动换行，标题栏被撑高，挤压内容区。

**做法**：

- `.title-h2` 已设 `white-space:nowrap`，**标题写短**，或用 `<span class="sub">` 把次要部分拆出去
- 页面标题控制在 16 个汉字以内
- 章节页标题（`.sec-title`，110px）控制在 8 个汉字以内
- 实在放不下就拆成「主标题 + 副标题」两页，不要缩字号

### 4. 字体分工：中文非衬线、英文数字衬线

**做法**：

- 中文正文 / 标题 → **Noto Sans SC**（`--font-sans`）
- 英文、数字、图注、公式 → **PT Serif**（`--font-serif`）
- 章节巨数 → **Archivo Black**（`--font-num`）
- 校训书法 → **Ma Shan Zheng**（`--font-motto`）
- swiss 主题下**全程无衬线**，字重 200 / 300 / 600，不要出现衬线字体

字体默认用 Google Fonts CDN 引入，模板里已预设；`style-assets/fonts/fonts-local.css` 为
Archivo Black / PT Serif 提供本地 woff2 兜底（校验器要求「Google Fonts 或本地 @font-face」至少存在一个）。
**不要写系统字体兜底之外的东西**，也不要在 slide 标记里写 `font-family`。

### 5. 不要给图片加厚边框 / 阴影

**现象**：为了「高级感」加了强阴影或黑框，瞬间变成商务 PPT。

**做法**：`.img-frame` 已带 1px 极淡边框 + 淡阴影，**不要再额外加** `box-shadow` 或 `border`。
swiss 主题下 `.img-frame` 自动变成直角 + 1px 边框 + 无阴影。

---

## 🟡 P1 · 排版节奏

### 6. 封面 / 章节页 / 正文页要交替

**做法**：

- 8 页以上的 deck 至少有 1 个封面 + 1 个章节页 + 1 个结尾页
- 每个章节页后面跟 2–4 页正文，不要一页一个章节
- 连续 5 页以上都是同一种版式 = 不允许

### 7. 大字报页和密集页要交替

**做法**：

- `.metric` 大数字页（`content-metrics`）后面跟一页密集页（表格 / 公式 / 列表）
- 密集页（`content-table` / `content-formula`）不要连续超过 2 页

### 8. 同一概念的英文 / 中文用法要统一

**做法**：全 deck 统一，不要混用。例如「Autoregressive Tax」全篇保持英文，不要有的页写「自回归税」有的页写「自回归税（Autoregressive Tax）」。
首次出现给一次中文注解，之后只用一种。

### 9. 页码自动编号，不要手写

模板用 CSS 计数器（`.pg::after { content: counter(pg) }`）自动编号，
**每页只放一个空的 `<div class="pg"></div>`**，不要写死数字，否则增删页会错位。

### 9b. 动效：每页只用模板自带的一套

**做法**：

- 模板已给标题上浮、标题线擦入、`.body` 子元素错峰上浮、章节巨数缓入 —— **够用了**
- 需要更多效果读 `references/animation-patterns.md`，但每页最多一个强调动效
- 动效不得遮挡文字、不得改变最终版式（动效结束必须回到 `transform:none`）
- 投影 / 录屏按 `B` 关掉全部动效，所以**动效不能承载信息**

---

## 🟢 P2 · 视觉打磨

### 10. 内容页不能大量留白（wu 专属硬约束）

**现象**：卡片只占上半页，下面一大片白；4 个大数字挤在中间一行，上下各空 300px。

**做法**：

- 内容页的栅格容器必须写 `style="flex:1;min-height:0"`，让卡片 / 图片拉伸填满内容区
- **不要求单页字数**。卡片内容少时：`ul.tick` 加 `.fill` 让要点均匀撑满卡片、字号提到 28–30px、
  底部用 `.keybar` 收口（这个 keybar 不要加 `.to-bottom`）
- `.metric` 自带卡片底色，4 个一组正好填满一行；不要加 `.plain`（那会去掉底色导致整行空白）
- 交付前跑 `validate-deck.mjs --measure`：**裸露画布 > 32%** 或 **纵向空白带 > 360px** 都会报警
  （页面自身 padding 约占 21%，所以 32% 意味着内容区基本填满）

### 11. `.keybar` 的内容必须包一层 `.kb`

**现象**：`.keybar` 里的 `<em>` 被拆成独立一列，文字断裂成几段。

**根因**：`.keybar` 是 `display:flex`，直接子元素会各占一列。

**做法**：

```html
<div class="keybar"><span class="kb">正文，<em>关键词标红</em>，继续正文。</span></div>
```

### 12. swiss 主题不要出现衬线字体

swiss 主题的硬规则是「任何衬线字体出现都是错的」。
模板已把 `--font-serif` / `--font-motto` 在 swiss 下都指向 Inter，
自定义的页脚文字采用无衬线 —— **不要为了好看把它改回书法体**。

### 13. 左文右图的对齐

- `.grid g2` 默认 `align-items:stretch`，左右两列等高
- 图片列用 `<figure class="img-frame fill">`，`.fill` 让它撑满高度
- 图注 `.img-cap` 放在 `.body` 里、`.grid` 外面，不要塞进 figure

---

## 🔵 P3 · 操作细节

### 14. 图片路径用相对路径

`index.html` 同级的 `style-assets/` 和 `figures/` 用相对路径引用，
`validate-deck.mjs` 会检查每个本地资源是否存在。不要写绝对路径或 `file://`。

### 15. 翻页导航要保留

模板的键盘、滚轮、触摸、屏幕按钮（`#nav-fb`）四套导航都要留着。
内嵌浏览器里键盘可能失焦，屏幕按钮是兜底 —— **不要删**。

### 16. 不要改 `assets/presenter/` 目录

`presenter.css` / `presenter.js` 是移植源文件，**模板已经内联了它们**。
改这两个文件不会生效，要改就改 `assets/template.html` 里的对应内联块。

### 17. 不要用 `display:none` 切页

模板用 `visibility` + `opacity` 切页。`display:none` 会破坏 `@media print` 和
演讲者视图的 iframe 预览。`validate-deck.mjs` 会检查并报错。

---

## 🧪 最终自检清单

交付前逐条确认：

- [ ] `node scripts/validate-deck.mjs index.html` → 0 error
- [ ] `node scripts/validate-deck.mjs index.html --measure` → 0 裁切、0「内容被 .body / .card 裁掉」，
      裸露画布全部 ≤ 32%，纵向空白带全部 ≤ 360px
- [ ] 每页都有 `data-slide-id`（唯一）/ `data-title` / `data-layout`
- [ ] `SPEAKER_NOTES` 的 id 与 `data-slide-id` 双向一一对应
- [ ] 有结论条的页面，结论能从该页图表或文字中读出
- [ ] 内容页看起来是满的：卡片内部没有大段空白（内容少的用了 `ul.tick.fill` + 放大字号）
- [ ] 键盘、滚轮、屏幕按钮三套导航都能翻页
- [ ] Esc 总览能开能关、能跳页
- [ ] 800×450 窗口下底栏不遮挡结论。收起后可改字和保存，展开后保留选区。
- [ ] 在 79、F1 和英文单词中间插入换行再恢复自动折行，原文中没有多出空格。
- [ ] 按 E 后可编辑正文、调整字号和对齐，能在光标处换行并恢复自动折行
- [ ] 已关联文件的 Ctrl+S 保存和「另存为」均保留文字与排版，重新打开后检查裁切
- [ ] P 演讲模式：观众屏打开、翻页同步、预览 iframe 跟随、备注显示、计时可启停
- [ ] L / C / X / B / W / F 六个快捷键都生效
- [ ] 演前检查面板 7 项无红
- [ ] 所选风格渲染正常，换风格后已复查版式
- [ ] 浏览器控制台零报错
- [ ] 需要交 PDF 时：`python scripts/export_pdf.py index.html --out slides.pdf` 页数与 slide 数一致，抽查一张内容页：卡片和屏幕上一样撑满（没有缩在上半页）
