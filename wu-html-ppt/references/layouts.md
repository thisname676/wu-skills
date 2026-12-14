# 版式库（layouts）

模板 `assets/template.html` 只带 4 页骨架示例（封面 / 章节页 / 一个内容页 / 结尾页）。
下面是可以直接复制的版式片段，**每页必须填 `data-slide-id` / `data-title` / `data-layout`**，
备注写在 `SPEAKER_NOTES` 数组里，`id` 与 `data-slide-id` 一一对应。

共 20 种版式。1–15 是基础版式，16–20 专门描述同一页中卡片的位置、大小和跨列方式。

按主图比例、说明项数量和视线顺序选排布。卡内可放图、表、文字或数值。需要连续比较的页可以复用排布。

所有版式共用同一套页面骨架：

```
.slide.top
  ├─ .titlebar   > .title-icon(.p1 .p2) + .title-h2(.sub)
  ├─ .title-rule
  ├─ .body       > 任意组件（flex column, gap 32px）
  ├─ .conclusion （可选，贴底）
  ├─ .brand      （空 div，CSS 贴 logo）
  └─ .pg         （空 div，CSS 计数器出页码）
```

---

## 1 · 封面 `data-layout="cover"`

```html
<section class="slide cover no-chrome" data-slide-id="s01" data-title="封面" data-layout="cover">
  <div class="cover-photo"><div class="mask"></div></div>
  <div class="cover-logo">wu-html-ppt</div>
  <h1 class="cover-title">文献分享与工作汇报</h1>
  <div class="cover-line"></div>
  <div class="cover-date"><span>学术汇报示例</span></div>
  <div class="cover-who"><span>HTML 演示模板</span></div>
</section>
```

结尾页把 `cover-title` 换成「敬请批评指正」即可，`data-layout="ending"`。

---

## 2 · 章节页 `data-layout="section"`

```html
<section class="slide section" data-slide-id="s02" data-title="研究背景" data-layout="section">
  <div class="sec-deco-tl"></div>
  <div class="sec-deco-br"></div>
  <div class="sec-num">01</div>
  <h2 class="sec-title">研究背景</h2>
  <div class="sec-line"></div>
  <div class="brand"></div>
  <div class="pg"></div>
</section>
```

`sec-num` 是章节序号（01 / 02 / 03），zju 主题下是渐变填充巨数，swiss 主题下是极细纯色。

---

## 3 · 双栏对照 `data-layout="content-duo"`

```html
<div class="body">
  <div class="grid g2" style="flex:1;min-height:0">
    <div class="card">
      <div class="card-h">左栏标题</div>
      <p class="card-p">一句话核心论点。</p>
      <ul class="tick fill" style="margin-top:14px;font-size:28px">
        <li>要点一：写成完整的一句话，不要只写一个词</li>
        <li>要点二：带一个数字或对比，更有说服力</li>
        <li>要点三：和右栏形成对照，标题措辞对仗</li>
      </ul>
      <div class="keybar" style="margin-top:16px"><span class="kb">这一栏的结论：<em>用一句话收住</em></span></div>
    </div>
    <div class="card">
      <div class="card-h">右栏标题</div>
      <p class="card-p">一句话核心论点。</p>
      <ul class="tick fill" style="margin-top:14px;font-size:28px">
        <li>要点一：和左栏同一位置写对应的内容</li>
        <li>要点二：两栏要点数量保持一致</li>
        <li>要点三：结尾用一句话点出差异</li>
      </ul>
      <div class="keybar" style="margin-top:16px"><span class="kb">这一栏的结论：<em>用一句话收住</em></span></div>
    </div>
  </div>
</div>
<div class="conclusion" style="margin-top:22px">结论：<em>关键结论</em></div>
```

`style="flex:1;min-height:0"` 让卡片拉伸填满内容区 —— **内容页必须这样写，否则上下留白**。

**内容少、卡片下半截空着时，按顺序用这三招**（上面的片段已经同时用了 ①②，模板示例页也是这个写法）：

1. `ul.tick` 加 `.fill` —— 要点在卡片里均匀撑开（`ul.tick.fill{flex:1;display:flex;flex-direction:column;justify-content:space-evenly}`）；
   同时把 `font-size` 提到 28–30px
2. 底部补一条 `.keybar` 收口（写在卡片里，列表撑开后它自然贴到卡底；**不要再加 `.to-bottom`**，
   `margin-top:auto` 会抢光剩余空间导致列表撑不开）
3. 还空就加要点 / 换成图文分栏（版式 14）/ 把两页内容合成一页

校验器会把「纵向连续空白带 > 360px」报成警告，裸露画布阈值是 32%。

---

## 4 · 大数字指标 `data-layout="content-metrics"`

```html
<div class="body">
  <div class="grid g4" style="flex:1;min-height:0">
    <div class="metric"><div class="num">79.46%</div><div class="lab">相对基座的幻觉降幅</div></div>
    <div class="metric"><div class="num">7B</div><div class="lab">参数规模 · 对标 GPT-4o mini</div></div>
    <div class="metric"><div class="num">36.3万</div><div class="lab">合成 CoT 推理链</div></div>
    <div class="metric"><div class="num">20.0万</div><div class="lab">合成 QA 问答对</div></div>
  </div>
  <div class="keybar"><span class="kb">补充说明，<em>关键词用 em 标红</em>。</span></div>
</div>
```

- `.metric` 自带卡片底色，4 个一组正好填满一行
- 列数用 `g2 / g3 / g4`，按指标数量选
- 不要加 `.plain`（那会去掉底色，导致整行空白）

---

## 5 · 序号列表 + 示意图 `data-layout="content-seq"`

```html
<div class="body">
  <div class="grid g2" style="flex:1;min-height:0;align-items:stretch">
    <div style="display:flex;flex-direction:column;gap:20px;min-height:0">
      <div style="display:flex;gap:20px;align-items:flex-start">
        <div class="seq">1</div>
        <div><div style="font-size:35px;font-weight:700;line-height:1.25;margin:0 0 10px;color:var(--accent-2)">决策层智能体</div>
             <div style="font-size:24px;line-height:1.5">DeepSeek-R1 驱动，宏观决策</div></div>
      </div>
      <!-- 重复 2、3 -->
      <div class="keybar" style="flex:1"><span class="kb">每一层只做一件事：<em>决策管策略，任务管流程，执行管动作</em></span></div>
    </div>
    <figure class="img-frame fill"><img src="figures/crop/f2b-prompts.png" alt="提示词实现"></figure>
  </div>
  <div class="img-cap">Fig. 2b —— 提示词结构</div>
</div>
```

`.card-h` / `.card-p` 的字号和间距只作用于 `.card` 内部（选择器是 `.card .card-h`）。
像这个版式一样把标题写在卡片外面时，要自己写 `font-size:35px;font-weight:700;line-height:1.25`，
直接用 `class="card-h"` 会被当成普通 div（只有 26px）。

---

## 6 · 表格 + 读数 `data-layout="content-table"`

```html
<div class="body">
  <figure class="img-frame fill" style="flex:1;min-height:0"><img src="figures/crop/f4a-benchmark.png" alt="主基准"></figure>
  <div class="img-cap">Fig. 4a —— 与基座、GPT-4o-mini、DeepSeek-R1、GPT-o3 的对比</div>
  <div class="grid g2">
    <div class="card card-white">
      <div class="card-h">三大关键读数</div>
      <ul class="tick">
        <li>ThChem1.0 <b class="em-red">79.45</b> 超越 GPT-4o-mini 的 76.94</li>
        <li>ChemJudge <b class="em-red">4.71</b>，相对基座降低 79.46%</li>
      </ul>
    </div>
    <div class="card card-white">
      <div class="card-h">评测可靠性保障</div>
      <ul class="tick"><li>ChemJudge 共 471 题，LLM-as-Judge 形式</li></ul>
    </div>
  </div>
</div>
```

纯表格用 `table.t`（紧凑版加 `.dense`），强调行加 `tr.hl`，强调单元格加 `td.k`：

```html
<table class="t">
  <tr><th>先验</th><td>qa_synth --concurrency 16</td></tr>
  <tr><th>观测</th><td>{"gpu_vram_usage": "92%", …}</td></tr>
  <tr><th>后验</th><td class="k">qa_synth --concurrency 8</td></tr>
</table>
```

---

## 7 · 公式 `data-layout="content-formula"`

```html
<div class="body">
  <div class="grid g2" style="flex:1;min-height:0;align-items:stretch">
    <div style="display:flex;flex-direction:column;gap:16px;min-height:0">
      <div class="tag" style="align-self:flex-start">部分可观测决策过程 ⟨S, A, T, R, Ω⟩</div>
      <div class="formula" style="flex:1">
        <div class="lab">全局效用函数（崩溃惩罚项 λ → ∞）</div>
        U(d, θ) = QualityGain(d, θ) − β·ResourceCost(d, θ) − λ·𝕀<sub>Crash</sub>
      </div>
      <div class="formula" style="flex:1">
        <div class="lab">贝叶斯信念更新</div>
        b<sub>t</sub>(θ) ∝ P(T<sub>t</sub> | θ, d<sub>t−1</sub>) · b<sub>t−1</sub>(θ)
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:16px;min-height:0">
      <div class="card card-white" style="flex:none"><table class="t">…</table></div>
      <div class="grid g3" style="flex:none">
        <div class="metric"><div class="num">22×</div><div class="lab">vs 同步模式</div></div>
        <div class="metric"><div class="num">+25%</div><div class="lab">vs 固定并发 50</div></div>
        <div class="metric"><div class="num">+6.5%</div><div class="lab">vs 固定并发 100</div></div>
      </div>
      <div class="keybar" style="flex:1"><span class="kb">G-Frame 自适应曲线<em>全程无中断</em></span></div>
    </div>
  </div>
</div>
```

`.formula` 用 `font-family: var(--font-serif)`（PT Serif），公式里的上下标直接写 `<sub>` / `<sup>`。

---

## 8 · 目录页 `data-layout="content-toc"`（借鉴 html-ppt-skill `toc`）

```html
<div class="body">
  <div class="grid g3" style="flex:1;min-height:0">
    <div class="card"><div class="seq" style="margin-bottom:16px">01</div>
      <div class="card-h">研究背景</div>
      <ul class="tick fill" style="font-size:27px"><li>两个「税」与科学领域的幻觉</li><li>现有约束方法的局限</li><li>本文要回答的问题</li></ul></div>
    <div class="card"><div class="seq" style="margin-bottom:16px">02</div>
      <div class="card-h">G-Frame 框架</div>
      <ul class="tick fill" style="font-size:27px"><li>三层智能体分工</li><li>博弈论提示词</li><li>裁判回路</li></ul></div>
    <div class="card"><div class="seq" style="margin-bottom:16px">03</div>
      <div class="card-h">实验与应用</div>
      <ul class="tick fill" style="font-size:27px"><li>四大基准、九类任务</li><li>与 GPT-4o mini 对比</li><li>化学领域落地</li></ul></div>
  </div>
</div>
<div class="conclusion" style="margin-top:22px">三个问题：<em>为什么幻觉、怎么约束、效果如何</em></div>
```

章节多于 3 个用 `g4`，少于 3 个用 `g2`。每章下面用 `ul.tick.fill` 列 2–3 个小节来撑满卡片；
只写一句 `.card-p` 的话卡片下半截会空出来（校验器会报纵向空白带）。

---

## 9 · 三栏要点 `data-layout="content-tri"`（借鉴 `three-column`）

```html
<div class="body">
  <div class="grid g3" style="flex:1;min-height:0">
    <div class="card"><div class="card-h">决策层</div>
      <ul class="tick fill" style="font-size:28px"><li>宏观策略：决定下一步做什么</li><li>资源分配：把算力给关键环节</li><li>崩溃惩罚：越界立即扣分</li></ul></div>
    <div class="card"><div class="card-h">任务层</div>
      <ul class="tick fill" style="font-size:28px"><li>流程编排：把目标拆成子任务</li><li>智能体调度：按能力分配</li><li>质量门控：不合格就打回</li></ul></div>
    <div class="card"><div class="card-h">执行层</div>
      <ul class="tick fill" style="font-size:28px"><li>具体动作：调用工具完成操作</li><li>工具调用：只执行、不做决策</li><li>结果回传：结构化消息上报</li></ul></div>
  </div>
  <div class="keybar"><span class="kb">每一层只做一件事，<em>层间只传结构化消息</em></span></div>
</div>
```

---

## 10 · 横向时间线 `data-layout="content-timeline"`（借鉴 `timeline`）

适合方法演进、研究历程、项目阶段：

```html
<div class="body">
  <div class="grid g4" style="flex:1;min-height:0">
    <div class="card card-white"><div class="seq" style="margin-bottom:14px;width:auto;min-width:60px;padding:0 10px;align-self:flex-start">2023</div>
      <div class="card-h" style="color:var(--accent)">阶段一</div>
      <ul class="tick fill" style="font-size:26px"><li>基础模型出现幻觉</li><li>缺少可验证约束</li><li>评测集尚未统一</li></ul></div>
    <div class="card card-white"><div class="seq" style="margin-bottom:14px;width:auto;min-width:60px;padding:0 10px;align-self:flex-start">2024</div>
      <div class="card-h" style="color:var(--accent)">阶段二</div>
      <ul class="tick fill" style="font-size:26px"><li>RAG 检索增强</li><li>领域微调尝试</li><li>幻觉仍未根除</li></ul></div>
    <div class="card card-white"><div class="seq" style="margin-bottom:14px;width:auto;min-width:60px;padding:0 10px;align-self:flex-start">2025</div>
      <div class="card-h" style="color:var(--accent)">阶段三</div>
      <ul class="tick fill" style="font-size:26px"><li>多智能体分工</li><li>裁判模型引入</li><li>成本明显上升</li></ul></div>
    <div class="card card-white"><div class="seq" style="margin-bottom:14px;width:auto;min-width:60px;padding:0 10px;align-self:flex-start">2026</div>
      <div class="card-h" style="color:var(--accent)">本文</div>
      <ul class="tick fill" style="font-size:26px"><li>博弈论约束</li><li>领域数据合成</li><li>裁判回路兜底</li></ul></div>
  </div>
  <div class="keybar"><span class="kb">趋势：<em>从「更多数据」转向「更硬的约束」</em></span></div>
</div>
```

`.seq` 里放年份 / 阶段号都可以。`.seq` 默认 `width:60px`，放「01」够用，放四位年份会溢出蓝框 ——
按上面的写法改成 `width:auto;min-width:60px;padding:0 10px`，并加 `align-self:flex-start`，
否则它会作为 flex 子项被拉成整行宽。每个阶段下面用 `ul.tick.fill` 列 2–3 条，卡片才撑得满。

---

## 11 · 流程步骤 `data-layout="content-process"`（借鉴 `process-steps`）

适合实验流程、数据管线、推理链：

```html
<div class="body">
  <div style="display:flex;align-items:stretch;gap:14px;flex:1;min-height:0">
    <div class="card" style="flex:1"><div class="card-h">① 预处理</div>
      <p class="card-p">把论文变成可训练的文本</p>
      <ul class="tick fill" style="margin-top:16px;font-size:25px"><li>PDF 解析为文本</li><li>清洗 OCR 噪声</li><li>按章节切分</li></ul></div>
    <div class="seq" style="align-self:center;width:48px">→</div>
    <div class="card" style="flex:1"><div class="card-h">② 合成</div>
      <p class="card-p">生成推理链与问答对</p>
      <ul class="tick fill" style="margin-top:16px;font-size:25px"><li>生成推理链</li><li>生成 QA 问答对</li><li>保留推导步骤</li></ul></div>
    <div class="seq" style="align-self:center;width:48px">→</div>
    <div class="card" style="flex:1"><div class="card-h">③ 裁判过滤</div>
      <p class="card-p">剔除含幻觉的样本</p>
      <ul class="tick fill" style="margin-top:16px;font-size:25px"><li>裁判模型打分</li><li>剔除幻觉样本</li><li>记录拒收原因</li></ul></div>
    <div class="seq" style="align-self:center;width:48px">→</div>
    <div class="card" style="flex:1"><div class="card-h">④ 训练</div>
      <p class="card-p">对齐到目标领域</p>
      <ul class="tick fill" style="margin-top:16px;font-size:25px"><li>SFT 监督微调</li><li>领域偏好对齐</li><li>得到领域模型</li></ul></div>
  </div>
  <div class="keybar"><span class="kb">裁判模型与被训模型<em>必须不同源</em>，否则幻觉自我强化</span></div>
</div>
```

步骤 3 个就删一组「卡片 + 箭头」，5 个就加一组。每张卡片写「一句说明 + 三条要点」并用 `.fill` 撑开，
只写一句 `card-p` 时卡片下半截会空出来。卡片较窄，要点控制在 10 个字以内。

---

## 12 · 优缺点对照 `data-layout="content-pros-cons"`（借鉴 `pros-cons`）

```html
<div class="body">
  <div class="grid g2" style="flex:1;min-height:0">
    <div class="card card-white">
      <div class="card-h" style="color:var(--accent)">优势</div>
      <ul class="tick fill" style="font-size:28px"><li>7B 规模可本地部署</li><li>幻觉率逼近 GPT-o3</li><li>合成数据成本低</li><li>训练数据全部可追溯</li></ul>
    </div>
    <div class="card card-white">
      <div class="card-h">局限</div>
      <ul class="tick fill" style="font-size:28px"><li>依赖裁判模型质量</li><li>仅验证化学领域</li><li>推理链长、推理成本高</li><li>尚未做跨语言评测</li></ul>
    </div>
  </div>
</div>
<div class="conclusion" style="margin-top:22px">评价：<em>规模换约束</em>的路线在规则明确的领域成立</div>
```

`.card-h` 默认是强调红（局限），优势列用 `style="color:var(--accent)"` 切成主色。

---

## 13 · 核心引用 `data-layout="content-quote"`（借鉴 `big-quote`）

放论文的核心主张、审稿人原话、专家判断：

```html
<div class="body">
  <div class="card card-white" style="flex:1;justify-content:space-evenly;text-align:center">
    <div>
      <p class="card-p" style="font-size:46px;line-height:1.6">「用博弈论约束替代概率模仿，让模型内化领域公理。」</p>
      <div class="img-cap" style="margin-top:20px">—— G-Frame, 2026, §3.2</div>
    </div>
    <div class="keybar" style="text-align:left"><span class="kb">解读：<em>约束比数据更重要</em> —— 这是全文的方法论前提</span></div>
  </div>
</div>
```

引用控制在 40 字以内；更长的引用拆成两页或改用 `content-duo`。
引用和出处包在同一个 `div` 里，下面补一条 `.keybar` 写「这句话为什么重要」，卡片用 `justify-content:space-evenly`
让两块内容上下均匀分布；只放一句话（或整体居中）时卡片上下会各空出 300px 以上（校验器报警）。
卡片用 `card-white`，浅蓝的 `.keybar` 在白底上才看得出是一条独立的解读条。

---

## 14 · 图文分栏 `data-layout="content-image-text"`（借鉴 `image-text-split`）

```html
<div class="body">
  <div class="grid g2" style="flex:1;min-height:0;grid-template-columns:3fr 2fr">
    <figure class="img-frame fill"><img src="figures/crop/f2a-architecture.png" alt="框架总览"></figure>
    <div style="display:flex;flex-direction:column;gap:16px;min-height:0">
      <div class="card"><div class="card-h">读图顺序</div>
        <ul class="tick"><li>先看三层智能体</li><li>再看提示词流向</li><li>最后看裁判回路</li></ul></div>
      <div class="keybar" style="flex:1"><span class="kb">图比文字先讲，<em>用手指图</em>，不要念页面</span></div>
    </div>
  </div>
  <div class="img-cap">Fig. 2a —— G-Frame 三层架构</div>
</div>
```

`grid-template-columns:3fr 2fr` 让图占 60%；图是竖长型就反过来 `2fr 3fr`。

---

## 15 · 图片网格 `data-layout="content-image-grid"`（借鉴 `image-gallery`）

多张子图并排对比：

```html
<div class="body">
  <div class="grid g3" style="flex:1;min-height:0">
    <div style="display:flex;flex-direction:column;min-height:0">
      <figure class="img-frame fill" style="flex:1;min-height:0"><img src="figures/crop/f3a-squad.png" alt=""></figure>
      <div class="img-cap">Fig. 3a —— SQuAD</div></div>
    <div style="display:flex;flex-direction:column;min-height:0">
      <figure class="img-frame fill" style="flex:1;min-height:0"><img src="figures/crop/f3b-concurrency.png" alt=""></figure>
      <div class="img-cap">Fig. 3b —— 并发控制</div></div>
    <div style="display:flex;flex-direction:column;min-height:0">
      <figure class="img-frame fill" style="flex:1;min-height:0"><img src="figures/crop/f3c-diels-alder.png" alt=""></figure>
      <div class="img-cap">Fig. 3c —— Diels-Alder</div></div>
  </div>
</div>
<div class="conclusion" style="margin-top:22px">三组实验一致：<em>自适应并发无中断</em></div>
```

图注写在图框外面时，外层要包一层 `display:flex;flex-direction:column;min-height:0`，图框写 `flex:1;min-height:0`。
不要给图框写 `height:100%` —— 图注已经占了一部分高度，图框再按整个格子的高度算宽高比，会横向撑爆栅格、把图注挤出去。

---

## 16 · 左一大卡，右侧六宫格 `data-layout="content-side-six"`

左侧大卡跨满三行。右侧有两列三行，六个说明框可按原图面板 a–f 排序。大卡也可放需要对应多个要点的表格。

```html
<div class="panel-grid panels-side-six">
  <figure class="img-frame"><img src="figures/f1.png" alt="G-Frame 总览与六个面板"></figure>
  <div class="panel-matrix">
    <article class="card"><h3 class="card-h">a｜两种博弈</h3><p class="card-p">团队博弈组织分工，贝叶斯博弈根据反馈更新策略。</p></article>
    <article class="card card-white"><h3 class="card-h">b｜公开数据</h3><p class="card-p">化学标签数据规模不一，使用前需要核验质量。</p></article>
    <article class="card card-white"><h3 class="card-h">c｜预训练语料</h3><p class="card-p">清洗文献和书籍文本，扩增书籍语料。</p></article>
    <article class="card"><h3 class="card-h">d｜微调样本</h3><p class="card-p">从期刊文本构造问答和思维链。</p></article>
    <article class="card"><h3 class="card-h">e｜模型训练</h3><p class="card-p">从检查点评分获得反馈，调整后续训练。</p></article>
    <article class="card card-white"><h3 class="card-h">f｜语料组成</h3><p class="card-p">按化学子领域呈现期刊语料的组成。</p></article>
  </div>
</div>
```

## 17 · 左一大卡，右侧三张竖排 `data-layout="content-side-three"`

左侧用一张卡承载主图、表格或截图。右列从上到下设三张同宽卡片，可依箭头或讲解顺序排列。

```html
<div class="panel-grid panels-side-three">
  <figure class="img-frame"><img src="figures/f3bc.png" alt="同一道 Diels–Alder 机理题的三种回答"></figure>
  <div class="panel-stack">
    <article class="card card-white"><h3 class="card-h">基座模型</h3><p class="card-p">回答把反应产物写错，对热反应能垒的说明也有问题。</p></article>
    <article class="card"><h3 class="card-h">常规训练组</h3><p class="card-p">识别出这是环加成反应，对题目要求的机理细节展开有限。</p></article>
    <article class="card card-white"><h3 class="card-h">G-Frame 训练组</h3><p class="card-p">进一步解释了协同机理，并讨论溶剂可能如何影响立体选择性。</p></article>
  </div>
</div>
```

## 18 · 上方横跨，底部三列 `data-layout="content-top-three"`

主图卡横跨全宽。下方三张等宽卡并排，适合横向流程、并列组件或三个数据要点。

```html
<div class="panel-grid panels-top-three">
  <figure class="img-frame"><img src="figures/f1e.png" alt="OmniChem 训练与检查点反馈流程"></figure>
  <article class="card card-white"><h3 class="card-h">训练起点</h3><p class="card-p">以 Qwen2.5-7B-Instruct 为基座，开展领域预训练和监督微调。</p></article>
  <article class="card"><h3 class="card-h">检查点反馈</h3><p class="card-p">用 ChemJudge 评估中途模型，将模型表现交给决策智能体。</p></article>
  <article class="card card-white"><h3 class="card-h">调整后续训练</h3><p class="card-p">根据反馈调整学习率或有针对性地扩增数据，再看后续检查点。</p></article>
</div>
```

## 19 · 上方横跨，底部宽窄双栏 `data-layout="content-wide-top"`

上方横跨一张较浅的宽卡，下面左栏宽、右栏窄。适合上方放宽截图，下面放表格和读数说明。

```html
<div class="panel-grid panels-wide-top">
  <figure class="img-frame"><img src="figures/process-agent-weknora.jpg" alt="WeKnora 六个专题库界面"></figure>
  <article class="card card-white"><h3 class="card-h">六库统计摘要</h3><table class="t"><thead><tr><th scope="col">专题库</th><th scope="col">文档</th><th scope="col">检索片段</th></tr></thead><tbody><tr><td>科研文献与学位论文</td><td>3,403</td><td>333,510</td></tr><tr><td>专利</td><td>47,738</td><td>203,061</td></tr><tr><td>六库合计</td><td>55,457</td><td>564,057</td></tr></tbody></table></article>
  <article class="card"><h3 class="card-h">下一步深度抽取</h3><p class="card-p">表格采用 WeKnora v2 核验记录。后续从已筛选的 2,610 篇论文和 16,173 件专利中提取工艺事实及证据。</p></article>
</div>
```

## 20 · 两栏分别叠两张和三张 `data-layout="content-two-three"`

两列分别分行，行高各自计算。适合把作者工作评价放左侧，把三条开发启示放右侧。

```html
<div class="panel-grid panels-two-three">
  <div class="panel-stack">
    <article class="card"><h3 class="card-h">方法贡献</h3><p class="card-p">G-Frame 把角色分工、核验和自适应调整用到轻量化学模型的数据构建与训练流程。</p></article>
    <article class="card"><h3 class="card-h">模型结果</h3><p class="card-p">ChemJudge 幻觉率下降幅度较大。ChemBench-Text 的准确率提升有限，训练成本需要结合任务判断。</p></article>
  </div>
  <div class="panel-stack">
    <article class="card card-white"><h3 class="card-h">借鉴其他领域的协作方式</h3><p class="card-p">从不同专业团队的分工和交接中寻找可写进工作流的规则。</p></article>
    <article class="card card-white"><h3 class="card-h">按步骤清洗数据</h3><p class="card-p">分别检查符号、语义和格式，保留原文位置用于复核。</p></article>
    <article class="card card-white"><h3 class="card-h">给核验留出回路</h3><p class="card-p">发现错误时，给出具体证据并退回对应步骤修订。</p></article>
  </div>
</div>
```

## 简洁学术风格参考

| 参考 | 适合借鉴的视觉做法 | 适用页面 |
|---|---|---|
| 风格 4 Academic Paper、风格 5 Engineering Whiteprint，参考 html-ppt-skill | 暖白或纯白底、细线分隔、单一强调色，留出完整的图表区 | 原文复现、数据对照、工程图 |
| guizang-ppt-skill 的 Swiss Style | 按公共网格对齐，正文一侧留给大图，另一侧按同宽卡片分组 | 系统架构、实验流程、结果对照 |
| frontend-slides 的 Swiss Modern、Paper & Ink | 借鉴不对称栏宽和细横线。暖白纸面可用在文献扉页，机制页沿用清楚的网格 | 文献简介、大图与读图说明 |

## 网页内微调组合版式

按 `E` 打开编辑栏。带左右两列的组合网格可以重设栏宽，左大卡是图时可以改成通栏。「左一大卡，右侧三张竖排」可以暂时隐藏任一右栏卡片，剩余卡片补位。设置和文字一起写入 HTML。

需跨页核对的同一数值，可为两处数字设相同的 `data-check-metric`（例如 `<b data-check-metric="实际样本数">120</b>`）。同一标记只用于对象、单位和统计口径完全一致的数值，渲染校验会列出不一致的页码。

## 组件速查

| 类名 | 用途 | 备注 |
|---|---|---|
| `.card` | 浅蓝圆角卡片 | 内容顶对齐；想让某元素贴底加 `.to-bottom` |
| `.card.card-white` | 白底描边卡片 | 用于表格 / 对照 |
| `.card-h` / `.card-p` | 卡片标题 / 正文 | 只在 `.card` 内生效（选择器是 `.card .card-h`）；标题默认红（zju）或主色（swiss） |
| `ul.tick` | 带 ✓ 的要点列表 | 不用自己写伪元素 |
| `ul.tick.fill` | 要点均匀撑满卡片 | 内容少时用；配合放大字号，见开头「三招」 |
| `.metric` | 大数字指标卡 | `.num` + `.lab`，自带底色 |
| `.seq` | 序号方块 | 蓝底白字，默认宽 60px；放四位年份等长文本时改成 `width:auto;min-width:60px;padding:0 10px`（见版式 10） |
| `.tag` | 橙底小标签 | 章节 / 分类标记 |
| `.keybar` | 浅蓝要点条 | 内层必须包 `<span class="kb">`，否则 `<em>` 会被拆成独立列 |
| `.conclusion` | 页底结论条 | 按需添加，外观跟随风格 |
| `.panel-grid` | 卡片组合网格 | 配 `.panels-*` 设置跨行、跨列和宽窄 |
| `.panel-stack` / `.panel-matrix` | 卡片子网格 | 单列竖叠 / 两列网格 |
| `.formula` | 公式块 | 左侧主色竖线 |
| `.img-frame` | 图片框 | 白底 + 阴影 + 圆角；`.fill` 撑满高度 |
| `.img-cap` | 灰色图注 | 16px |
| `table.t` | 表格 | `.dense` 紧凑；`tr.hl` 高亮行；`td.k` 强调格 |
| `.em-red` / `.em-blue` / `.em-org` | 文字强调色 | |
| `.grid.g2/.g3/.g4` | 栅格 | |

## 配色与字号（1920×1080 基准，1pt = 2px）

| 变量 | zju | swiss |
|---|---|---|
| `--accent` | `#0B4189` 主蓝 | `#0B4189` |
| `--accent-2` | `#C00000` 强调红 | 同主色 |
| `--accent-3` | `#F79646` 分类橙 | 同主色 |
| `--surface-2` | `#E8EEF7` 卡片浅蓝 | `#ffffff` |
| `--concl-bg` | `#FDEADA` 结论浅橙 | 透明 + 上边框线 |
| `--radius` | `18px` | `0` |
| `--shadow` | 有 | 无 |
| 正文字重 | 700 | 300 |
| 标题字重 | 700 | 200 |
| 页面标题 | 56px | 58px |
| 正文 | 26px | 26px |
| 卡片标题 | 35px | 35px |
| 结论条 | 32px | 30px |
| 指标数字 | 72px | 78px |
| 图注 | 16px | 16px |

换主题只改 `<html data-theme="zju|swiss">`，所有组件自动跟随，不用改 HTML。
