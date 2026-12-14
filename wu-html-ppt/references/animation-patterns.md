# 动效模式参考（animation-patterns）

> 本文件对应 `assets/template.html` 里**真实存在**的动效系统。模板只有两个默认 keyframe
> （`wu-rise` / `wu-wipe`）和两个按需 keyframe（`wu-pop` / `wu-blur`），全部由 `.slide.active` 触发。
> 不要引入 IntersectionObserver、scroll-snap、Motion One 或任何动效库 —— 模板不用这些。

## 1. 模板动效系统怎么工作

### 触发方式：`.slide.active`，不是滚动监听

切页时引擎给当前页加 `.active`，CSS 选择器 `.slide.active xxx` 立即命中，动画播放一次。
离开页面时 `.active` 被移除，下次再进入会**重播**。不需要 IntersectionObserver，也不需要 `data-anim` 属性。

### 两个默认 keyframe

```css
@keyframes wu-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes wu-wipe{from{opacity:0;clip-path:inset(0 100% 0 0)}to{opacity:1;clip-path:inset(0)}}
```

- `wu-rise`：从下方 22px 上浮淡入 —— 标题、正文块、结论条都用它
- `wu-wipe`：从左向右擦入 —— 标题下方的横线用它

缓动统一走 `var(--ease)`（`cubic-bezier(.16,1,.3,1)`）。

### 默认挂载点（模板已写好，不用自己加）

| 元素 | keyframe | 延迟 |
|---|---|---|
| `.titlebar` | wu-rise | 0 |
| `.title-rule` | wu-wipe | .08s |
| `.body > *`（直接子元素） | wu-rise | .10s 起每个 +.08s，最多到第 6 个（.50s） |
| `.conclusion` | wu-rise | .30s |
| `.sec-num` / `.sec-title` / `.sec-line` | wu-rise / wu-wipe | 0 / .12s / .22s |
| `.cover-title` | wu-rise | .10s |

每个动画 `animation-fill-mode: both`，结束后停在 `transform:none;opacity:1` —— **动效不改变最终版式**。

### 两个按需 keyframe（模板已定义，默认不挂任何元素）

```css
@keyframes wu-pop{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}
@keyframes wu-blur{from{opacity:0;filter:blur(12px)}to{opacity:1;filter:none}}
```

下面的 recipe 会用到它们。

## 2. 全局开关：low-power 与 reduced-motion

```css
body.low-power *,body.low-power *::before,body.low-power *::after{animation:none !important;transition:none !important}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation-duration:.01ms !important;transition-duration:.2s !important}}
```

- 按 `B` 或调 `window.__setLowPowerMode(true)` 会给 `body` 加 `.low-power`，**所有动画瞬间关闭**，页面直接呈现最终状态
- 演讲者模式进入时自动开低功耗（翻页不需要动效）；退出时恢复原状
- `validate-deck.mjs --measure` 和 `export-pdf.mjs` 测量 / 导出前也会开低功耗，保证采样到的是最终版式
- 系统开了「减少动态效果」时同样关闭

**推论：动效不能承载信息。** 任何靠动画才出现的内容（计数器、逐字打出、擦入后才可见的文字）
在低功耗模式下必须依然完整可见。

## 3. Recipes（按需复制到模板 `<style>` 末尾）

每个 recipe 都是一条完整的 CSS 规则，直接粘到 `template.html` 的 `</style>` 前。
**同一页只用一个 recipe**，其余元素保持默认的 wu-rise。

### Recipe A · 指标数字缩放入场

大数字页（`content-metrics`）让 `.num` 从 82% 弹到 100%，比整块卡片上浮更有「数字落地」感。

```css
.slide.active .metric .num{animation:wu-pop .45s var(--ease) .25s both}
```

注意 `.metric` 本身仍随 `.body > *` 做默认上浮；这里只叠加数字自身的缩放，两层不冲突。

### Recipe B · 序号依次点亮

序号列表页（`content-seq`）里 `.seq` 分散在各自的行容器中，默认不吃 `.body > *` 的错峰。
给**行容器**加 class `seq-stagger`，再用 `nth-child` 给每个 `.seq` 排延迟：

```html
<div class="seq-stagger" style="display:flex;flex-direction:column;gap:20px">
  <div style="display:flex;gap:20px"><div class="seq">1</div><div>…</div></div>
  <div style="display:flex;gap:20px"><div class="seq">2</div><div>…</div></div>
  <div style="display:flex;gap:20px"><div class="seq">3</div><div>…</div></div>
</div>
```

```css
.slide.active .seq-stagger > div:nth-child(1) .seq{animation:wu-pop .4s var(--ease) .15s both}
.slide.active .seq-stagger > div:nth-child(2) .seq{animation:wu-pop .4s var(--ease) .30s both}
.slide.active .seq-stagger > div:nth-child(3) .seq{animation:wu-pop .4s var(--ease) .45s both}
.slide.active .seq-stagger > div:nth-child(4) .seq{animation:wu-pop .4s var(--ease) .60s both}
```

序号超过 4 个就按同样的步长续写 `nth-child(5)`、`nth-child(6)`。

### Recipe C · 公式块擦入

公式页（`content-formula`）让 `.formula` 从左向右擦入，和标题线的 wu-wipe 呼应：

```css
.slide.active .formula{animation:wu-wipe .55s var(--ease) .20s both}
.slide.active .formula:nth-of-type(2){animation-delay:.32s}
.slide.active .formula:nth-of-type(3){animation-delay:.44s}
```

`nth-of-type` 只对同类型兄弟元素生效；三个 `.formula` 必须是同一个父容器的直接子元素
（模板的公式版式已经满足）。

### Recipe D · 图片框模糊入场

图片页让 `.img-frame` 从模糊到清晰，适合论文原图：

```css
.slide.active .img-frame{animation:wu-blur .6s var(--ease) .18s both}
```

一页有多张图时给每个 `.img-frame` 排延迟：

```css
.slide.active .img-frame:nth-of-type(2){animation-delay:.30s}
.slide.active .img-frame:nth-of-type(3){animation-delay:.42s}
```

**注意**：`filter:blur` 在低端投影机上可能掉帧。如果现场机器性能差，这一页改回默认（删掉这条规则即可）。

## 4. 写新动效的规则

- **只允许 4 个 keyframe**：`wu-rise` / `wu-wipe` / `wu-pop` / `wu-blur`。要新效果先想能不能用这四个组合出来
- **只能挂在 `.slide.active` 下**，不要挂常驻动画（呼吸、旋转、流光）
- **`animation-fill-mode` 必须是 `both`**，结束态必须等于静态版式
- **最长延迟 + 时长 ≤ 1.1s**，超过会让翻页显得迟钝
- **每页最多一个 recipe**；标题线、结论条的默认动效不算
- **不要用 `will-change`、不要用 JS 驱动动画**

## 5. 排错

| 现象 | 原因 | 处理 |
|---|---|---|
| 加了 recipe 没反应 | 选择器没命中 —— 元素不是 `.slide.active` 的后代，或 class 名拼错 | 用浏览器 DevTools 查元素是否匹配 `.slide.active xxx` |
| 元素一直不可见 | 自定义规则忘了写 `both`，动画结束后回到 `from` 态 | 补上 `animation-fill-mode: both` |
| 测量 / 导出时内容缺失 | 采样时动画还没播完 | 用 `validate-deck.mjs --measure` / `export-pdf.mjs`，两者都会先开低功耗 |
| 页面卡顿 | `filter:blur` 用在超大图上 | 删掉 Recipe D，或缩小图片尺寸 |
| 翻页时上一页内容闪一下 | 给 `.slide` 本身加了动画 | 不要动 `.slide`，只动它的子元素 |
