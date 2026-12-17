#!/usr/bin/env node
/**
 * wu-html-ppt 校验脚本
 *
 *   node scripts/validate-deck.mjs <deck.html> [选项]
 *
 * 选项：
 *   --measure            渲染测量（需要 Playwright 和浏览器，无法执行时退出码为 1）
 *   --shots <dir>        配合 --measure，逐页截图到该目录
 *   --theme <name>       配合 --measure，强制用指定主题渲染（zju | swiss | seminar | paper | whiteprint）
 *   --strict             把 warning 也当作失败
 *   --quiet              只输出结论
 *
 * 退出码：0 通过 / 1 校验失败或请求的渲染未完成 / 2 参数错误
 */
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--'));
const opt = (name) => argv.includes(name);
const val = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : null;
};

if (!file) {
  console.error('Usage: node scripts/validate-deck.mjs <deck.html> [--measure] [--shots <dir>] [--theme <name>] [--strict] [--quiet]');
  process.exit(2);
}
if (!existsSync(file)) {
  console.error(`找不到文件: ${file}`);
  process.exit(2);
}

const MEASURE = opt('--measure');
const SHOTS = val('--shots');
const THEME_OVERRIDE = val('--theme');
const STRICT = opt('--strict');
const QUIET = opt('--quiet');

const html = readFileSync(file, 'utf8');
const htmlNoComment = html.replace(/<!--[\s\S]*?-->/g, '');
const dir = path.dirname(path.resolve(file));

const errors = [];
const warnings = [];
const notes = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const log = (...a) => { if (!QUIET) console.log(...a); };

/* ---------------- 1. 文档骨架 ---------------- */
const theme = html.match(/<html\b[^>]*\bdata-theme="([^"]+)"/)?.[1];
if (!theme) err('缺少 <html data-theme="...">，无法确定主题');
else if (!['zju', 'swiss', 'seminar', 'paper', 'whiteprint'].includes(theme)) warn(`data-theme="${theme}" 不是内置预设（zju / swiss / seminar / paper / whiteprint），请确认是自定义主题`);

if (!/<main[^>]*\bid="deckStage"/.test(htmlNoComment)) err('缺少 <main id="deckStage"> 舞台容器');
const hasGoogleFonts = /fonts\.googleapis\.com\/css2/.test(html);
const hasLocalFonts = /@font-face/.test(htmlNoComment) || /fonts-local\.css/.test(html);
if (!hasGoogleFonts && !hasLocalFonts) {
  err('缺少 Web Font 来源：需要 Google Fonts <link>，或本地 @font-face（style-assets/fonts/fonts-local.css）');
} else if (!hasLocalFonts) {
  notes.push('字体仅走 Google Fonts；国内网络不稳时建议启用 style-assets/fonts/fonts-local.css 本地兜底');
}
if (/<section[^>]*class="[^"]*\bslide\b[^"]*"[^>]*>[\s\S]*?<!--\s*SLIDES_HERE/.test(html)) {
  err('仍残留 <!-- SLIDES_HERE --> 占位符，幻灯片未替换');
}

/* ---------------- 2. 幻灯片 ---------------- */
const slideRe = /<section\b[^>]*class="[^"]*\bslide\b[^"]*"[^>]*>[\s\S]*?<\/section>/g;
const slides = [...htmlNoComment.matchAll(slideRe)].map((m, i) => ({
  no: i + 1,
  html: m[0],
  tag: m[0].match(/<section\b[^>]*>/)?.[0] ?? '',
}));
if (!slides.length) err('未找到任何 <section class="slide"> 页面');

const seenIds = new Map();
const BLEED = /deco|cover-photo|cover-logo|atmo|mask/;
slides.forEach((s) => {
  const id = s.tag.match(/\bdata-slide-id="([^"]+)"/)?.[1];
  const title = s.tag.match(/\bdata-title="([^"]+)"/)?.[1];
  const layout = s.tag.match(/\bdata-layout="([^"]+)"/)?.[1];
  const isChromeFree = /class="[^"]*\bno-chrome\b/.test(s.tag);
  const p = `p${s.no}`;

  if (!id) err(`${p} 缺少 data-slide-id`);
  else if (seenIds.has(id)) err(`${p} data-slide-id="${id}" 与 p${seenIds.get(id)} 重复`);
  else seenIds.set(id, s.no);

  if (!title) err(`${p} 缺少 data-title（总览与宫格要显示）`);
  if (!layout) err(`${p} 缺少 data-layout`);

  const isContent = (layout ?? '').startsWith('content-');
  const isSpecial = ['cover', 'section', 'ending'].includes(layout ?? '');

  if (isContent) {
    if (!/class="[^"]*\btitlebar\b/.test(s.html)) err(`${p}（${layout}）缺少 .titlebar 标题栏`);
    if (!/class="[^"]*\btitle-rule\b/.test(s.html)) err(`${p}（${layout}）缺少 .title-rule 标题分隔线`);
    if (!/class="[^"]*\bbody\b/.test(s.html)) err(`${p}（${layout}）缺少 .body 内容容器`);
  }
  if (!isSpecial && !isChromeFree) {
    if (!/class="[^"]*\bpg\b/.test(s.html)) warn(`${p} 缺少 .pg 页码元素`);
    if (!/class="[^"]*\bbrand\b/.test(s.html)) warn(`${p} 缺少 .brand 品牌 logo 元素`);
  }
  if (isSpecial && !isChromeFree && layout !== 'section') {
    warn(`${p}（${layout}）建议加 class="no-chrome" 隐藏校训 / logo / 页码`);
  }

  // 可见文字量（防留白的第一道静态防线）
  const text = s.html
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  s.textLen = text.length;
  if (isContent && s.textLen < 40) {
    warn(`${p}（${layout}）可见文字仅 ${s.textLen} 字，确认不是漏填内容`);
  }
  if (text.length === 0) err(`${p} 没有任何可见文字`);
  s.bleed = BLEED;
});

/* ---------------- 3. 引擎与 chrome 契约 ---------------- */
const REQUIRED_IDS = ['deckStage', 'progressFill', 'nav-fb', 'ppt-presenter-btn', 'overview-grid', 'editToggle', 'editHotzone'];
REQUIRED_IDS.forEach((id) => {
  if (!new RegExp(`\\bid="${id}"`).test(htmlNoComment)) err(`缺少 chrome 元素 #${id}（模板引擎依赖）`);
});

const REQUIRED_SYMBOLS = [
  ['function go(', '翻页函数 go(i, {force})'],
  ['function toggleOverview', '总览开关 toggleOverview()'],
  ['function setupStageScale', '舞台缩放 setupStageScale()'],
  ['__setLowPowerMode', '低功耗模式 __setLowPowerMode()'],
  ['__SPEAKER_NOTES__', '演讲备注 __SPEAKER_NOTES__'],
  ['__pptPresenter', '演讲者视图模块 __pptPresenter'],
  ['const slides', '全局 slides 数组'],
  ['const total', '全局 total'],
];
REQUIRED_SYMBOLS.forEach(([sym, desc]) => {
  if (!html.includes(sym)) err(`缺少引擎符号 ${sym}（${desc}）—— 演讲者视图依赖它`);
});

if (!/onSlideChange\(idx\)/.test(html)) {
  err('go() 内未调用 window.__pptPresenter?.onSlideChange(idx)，演讲者视图无法跟随翻页');
}
if (!/handleKey\(e\)/.test(html)) {
  err('键盘处理未让位给 window.__pptPresenter?.handleKey(e)，演讲者快捷键会被吞掉');
}

/* ---------------- 3b. 演讲者运行时契约 ---------------- */
const PRESENTER_CONTRACTS = [
  ['fitPresenterFrames', '预览 iframe 保持 16:9 自适应'],
  ['开始计时', '计时按钮文案「开始计时」'],
  ['继续计时', '计时按钮文案「继续计时」'],
  ['重置计时', '计时按钮文案「重置计时」'],
  ['showAudienceEnded', '观众屏「演示已结束」遮罩'],
  ['id="ppt-sync"', '同步状态元素 #ppt-sync'],
  ['id="ppt-reopen"', '「重新打开观众屏」按钮 #ppt-reopen'],
  ['__wuPptSync', '同步消息标记'],
  ['BroadcastChannel', '跨窗口同步通道'],
  ["type:'bye'", '退出演讲的 bye 消息'],
];
PRESENTER_CONTRACTS.forEach(([token, desc]) => {
  if (!html.includes(token)) err(`演讲者运行时契约缺失：${token}（${desc}）—— 改模板时不要删`);
});

/* ---------------- 4. 切页实现禁令 ---------------- */
if (/\.slide\s*\{[^}]*display\s*:\s*none/i.test(html)) {
  err('CSS 中出现 .slide{display:none}，模板要求用 visibility/opacity 切页（display:none 会破坏打印与 iframe 预览）');
}

/* ---------------- 4b. 打印版式契约 ---------------- */
// 屏幕上 .slide 是 flex 列，.body{flex:1} 靠它撑满。打印时若把 .slide 改成 display:block，
// 导出 PDF 的内容页会整体塌缩到页面上部 —— 屏幕测量（屏幕媒体）发现不了，只能在这里静态拦。
function cssBlock(src, openRe) {
  const m = openRe.exec(src);
  if (!m) return '';
  let depth = 0;
  for (let i = m.index + m[0].length - 1; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (!depth) return src.slice(m.index, i + 1); }
  }
  return src.slice(m.index);
}
const printCss = cssBlock(htmlNoComment, /@media\s*print\s*\{/g);
if (/\.slide\s*\{[^}]*display\s*:\s*block/.test(printCss)) {
  warn('@media print 把 .slide 改成了 display:block，导出 PDF 时内容页会塌缩（卡片不再撑满）—— 改成 display:flex !important');
}

/* ---------------- 5. 已移除能力不得复活 ---------------- */
const FORBIDDEN = [
  ['rehearsal', '排练模式'],
  ['ppt-rehearsal', '排练模式 UI'],
  ['autoEnabled', '自动翻页'],
  ['ppt-auto-', '自动翻页 UI'],
  ['finishRehearsal', '排练收尾'],
  ['armAutoAdvance', '自动翻页计时'],
];
FORBIDDEN.forEach(([token, desc]) => {
  if (html.includes(token)) err(`检测到已移除能力残留：${token}（${desc}）`);
});

/* ---------------- 6. 演讲备注 ---------------- */
let speakerNotes = null;
const notesMatch = html.match(/const\s+SPEAKER_NOTES\s*=\s*(\[[\s\S]*?\n\s*\])\s*;/);
if (!notesMatch) {
  err('未找到 const SPEAKER_NOTES = [...] 数组');
} else {
  try {
    // eslint-disable-next-line no-new-func
    speakerNotes = new Function(`return (${notesMatch[1]})`)();
  } catch (e) {
    err(`SPEAKER_NOTES 无法解析：${e.message}`);
  }
}

if (Array.isArray(speakerNotes)) {
  const noteIds = new Set();
  speakerNotes.forEach((n, i) => {
    const p = `备注[${i}]`;
    if (!n || typeof n !== 'object') { err(`${p} 不是对象`); return; }
    if (!n.id) err(`${p} 缺少 id`);
    else if (noteIds.has(n.id)) err(`${p} id="${n.id}" 重复`);
    else noteIds.add(n.id);
    if (!n.title) warn(`${p}（${n.id ?? '?'}）缺少 title`);
    if (!n.purpose) warn(`${p}（${n.id ?? '?'}）缺少 purpose`);
    if (!Array.isArray(n.talk) || n.talk.length === 0) warn(`${p}（${n.id ?? '?'}）缺少 talk[] 讲述要点`);
    if (typeof n.minutes !== 'number' || n.minutes <= 0) warn(`${p}（${n.id ?? '?'}）minutes 不是正数，计时计划会失真`);
    if (!n.section) warn(`${p}（${n.id ?? '?'}）缺少 section，章节进度条无法归组`);
  });

  const slideIds = new Set([...seenIds.keys()]);
  [...slideIds].filter((id) => !noteIds.has(id)).forEach((id) => err(`幻灯片 data-slide-id="${id}" 没有对应备注`));
  [...noteIds].filter((id) => !slideIds.has(id)).forEach((id) => err(`备注 id="${id}" 没有对应幻灯片`));

  const totalMin = speakerNotes.reduce((a, n) => a + (typeof n?.minutes === 'number' ? n.minutes : 0), 0);
  notes.push(`备注 ${speakerNotes.length} 条，计划总时长 ${totalMin.toFixed(1)} 分钟`);
  if (totalMin > 0 && (totalMin < 5 || totalMin > 60)) {
    warn(`计划总时长 ${totalMin.toFixed(1)} 分钟偏离常见组会汇报区间（5–60 分钟）`);
  }
}

/* ---------------- 7. 资源引用 ---------------- */
const srcs = [...htmlNoComment.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
const localSrcs = [...new Set(srcs.filter((s) => !/^(https?:|data:|blob:|#|mailto:|javascript:)/.test(s)))];
const missing = localSrcs.filter((s) => !existsSync(path.resolve(dir, decodeURIComponent(s.split('?')[0]))));
missing.forEach((s) => err(`本地资源不存在：${s}`));
notes.push(`本地资源 ${localSrcs.length} 个，全部存在${missing.length ? '（有缺失，见上）' : ''}`);

/* ---------------- 8. 占位符残留 ---------------- */
for (const slide of slides) {
  const visible = slide.html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]*>/g, ' ');
  for (const marker of ['TODO', 'FIXME', 'Lorem ipsum', '占位文字', 'XXX']) {
    if (visible.includes(marker)) warn(`p${slide.no} 检测到疑似占位内容「${marker}」`);
  }
}

/* ---------------- 9. 渲染测量（可选） ---------------- */
async function loadPlaywright() {
  const roots = [
    createRequire(import.meta.url),
    createRequire(pathToFileURL(path.join(process.cwd(), 'package.json')).href),
  ];
  for (const req of roots) {
    try {
      const resolved = req.resolve('playwright');
      const mod = await import(pathToFileURL(resolved).href);
      return mod.default || mod;
    } catch { /* 试下一个解析根 */ }
  }
  return null;
}

const MEASURE_JS = `() => {
  const act = document.querySelector('.slide.active');
  if (!act) return null;
  const SKIP = /deco|cover-photo|cover-logo|atmo|mask/;
  const pr = act.getBoundingClientRect();
  const W = pr.width, H = pr.height;

  // 9a. 裁切检测
  const clipped = [];
  act.querySelectorAll('*').forEach((el) => {
    const cls = el.className?.toString?.() || '';
    if (SKIP.test(cls)) return;
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const over = Math.max(pr.top - r.top, r.bottom - pr.bottom, pr.left - r.left, r.right - pr.right);
    if (over > 3) clipped.push({
      tag: el.tagName.toLowerCase(), cls: cls.slice(0, 34),
      txt: (el.textContent || '').trim().slice(0, 22), px: Math.round(over)
    });
  });

  // 9a2. .body / .card 静默裁切：overflow:hidden 会把超高内容直接切掉，而元素本身仍在画布内，
  //      上面的「元素 vs 画布」检测抓不到，必须单独量 scrollHeight / clientHeight
  const bodyClips = [];
  act.querySelectorAll('.body, .card').forEach((el) => {
    const dy = el.scrollHeight - el.clientHeight;
    const dx = el.scrollWidth - el.clientWidth;
    if (dy > 4 || dx > 4) bodyClips.push({ dy, dx, cls: el.classList.contains('card') ? 'card' : 'body' });
  });

  // 9b. 墨迹矩形：文字 + 图片/视频/画布 + 带背景图的元素（纯色卡片底不算墨迹）
  const ink = [];
  const walker = document.createTreeWalker(act, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.textContent.trim()) continue;
    const rg = document.createRange();
    rg.selectNodeContents(node);
    for (const r of rg.getClientRects()) {
      if (r.width > 1 && r.height > 1) ink.push([r.top, r.left, r.bottom, r.right]);
    }
  }
  act.querySelectorAll('img,video,canvas,svg').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 2 && r.height > 2) ink.push([r.top, r.left, r.bottom, r.right]);
  });

  // 9b2. 填充矩形：有可见背景色 / 背景图 / 边框的元素（卡片、结论条、表格线等）
  const filled = [];
  act.querySelectorAll('*').forEach((el) => {
    if (SKIP.test(el.className?.toString?.() || '')) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return;
    const bg = cs.backgroundColor;
    const alpha = bg && bg !== 'rgba(0, 0, 0, 0)' ? (bg.includes('rgba') ? parseFloat(bg.split(',')[3]) : 1) : 0;
    const bw = ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0);
    if (alpha > 0.05 || cs.backgroundImage !== 'none' || bw) {
      const r = el.getBoundingClientRect();
      if (r.width > 2 && r.height > 2) filled.push([r.top, r.left, r.bottom, r.right]);
    }
  });

  // 9b3. 裸露画布占比：采样点上既无墨迹也无填充，即直接看到画布背景
  const GX = 96, GY = 54;
  const grid = new Uint8Array(GX * GY);
  const stamp = (arr) => {
    for (const [t, l, b, r] of arr) {
      const x0 = Math.max(0, Math.floor((l - pr.left) / W * GX));
      const x1 = Math.min(GX - 1, Math.floor((r - pr.left) / W * GX));
      const y0 = Math.max(0, Math.floor((t - pr.top) / H * GY));
      const y1 = Math.min(GY - 1, Math.floor((b - pr.top) / H * GY));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * GX + x] = 1;
    }
  };
  stamp(ink); stamp(filled);
  let covered = 0;
  for (let i = 0; i < grid.length; i++) covered += grid[i];
  const bareRatio = +(1 - covered / grid.length).toFixed(3);

  // 9c. 纵向 / 横向墨迹覆盖与最大空白带（1px 分辨率，仅统计墨迹）
  const rows = new Uint8Array(Math.ceil(H));
  const cols = new Uint8Array(Math.ceil(W));
  let minT = Infinity, minL = Infinity, maxB = -Infinity, maxR = -Infinity;
  for (const [t, l, b, r] of ink) {
    const t0 = Math.max(0, Math.floor(t - pr.top)), b0 = Math.min(rows.length, Math.ceil(b - pr.top));
    const l0 = Math.max(0, Math.floor(l - pr.left)), r0 = Math.min(cols.length, Math.ceil(r - pr.left));
    for (let i = t0; i < b0; i++) rows[i] = 1;
    for (let i = l0; i < r0; i++) cols[i] = 1;
    minT = Math.min(minT, t - pr.top); minL = Math.min(minL, l - pr.left);
    maxB = Math.max(maxB, b - pr.top); maxR = Math.max(maxR, r - pr.left);
  }
  const longestGap = (arr) => {
    let best = 0, cur = 0, bestAt = 0;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i]) { cur = 0; } else { cur++; if (cur > best) { best = cur; bestAt = i - cur + 1; } }
    }
    return { gap: best, at: bestAt };
  };
  const vGap = longestGap(rows), hGap = longestGap(cols);

  const bboxArea = ink.length ? Math.max(0, maxB - minT) * Math.max(0, maxR - minL) : 0;
  const inkRows = rows.reduce((a, b) => a + b, 0);
  const inkCols = cols.reduce((a, b) => a + b, 0);

  // 9c. 显示标题、相邻重复文本和组合网格遮挡。
  const normalize = value => value.trim().replace(/\\s+/g, ' ');
  const visibleTitle = normalize(act.querySelector('.titlebar .title-h2, .sec-title, .cover-title')?.textContent || '');
  const duplicateText = [];
  const dedup = new Set();
  const prior = new Map();
  for (const el of act.querySelectorAll('.body :is(p,div,li)')) {
    if (!el.getClientRects().length || el.querySelector(':scope > :is(p,div,li,article,figure,table,ul,ol)')) continue;
    const value = normalize(el.textContent);
    if (value.length < 12) continue;
    if (!prior.has(el.parentElement)) prior.set(el.parentElement, new Set());
    const siblings = prior.get(el.parentElement);
    if (siblings.has(value) && !dedup.has(value)) {
      dedup.add(value);
      duplicateText.push(value.slice(0, 72));
    }
    siblings.add(value);
  }

  const panels = [...act.querySelectorAll('.panel-grid :is(.card,.img-frame)')]
    .filter(el => el.getClientRects().length).map(el => ({ el, box: el.getBoundingClientRect() }));
  const overlaps = [];
  for (const [index, first] of panels.entries()) {
    for (const second of panels.slice(index + 1)) {
      if (first.el.contains(second.el) || second.el.contains(first.el)) continue;
      const a = first.box, b = second.box;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) {
        overlaps.push([first, second].map(({el}) => normalize(
          el.querySelector('h3,.card-h')?.textContent || el.querySelector('img')?.alt || el.textContent
        ).slice(0, 36)));
      }
    }
  }
  const metrics = [...act.querySelectorAll('[data-check-metric]')].filter(el => el.getClientRects().length).map(el => ({
    key: el.dataset.checkMetric.trim(),
    value: normalize(el.textContent).replace(/[\\s,，]/g, '').replace(/％/g, '%'),
  })).filter(({key,value}) => key && value);

  return {
    visibleTitle, duplicateText, overlaps, metrics,
    layout: act.dataset.layout || '',
    title: act.dataset.title || '',
    clipped: clipped.slice(0, 8),
    clippedCount: clipped.length,
    bodyClips,
    bboxCoverage: +(bboxArea / (W * H)).toFixed(3),
    inkRowRatio: +(inkRows / rows.length).toFixed(3),
    inkColRatio: +(inkCols / cols.length).toFixed(3),
    bareRatio,
    vGap: vGap.gap, vGapAt: Math.round(vGap.at),
    hGap: hGap.gap, hGapAt: Math.round(hGap.at),
    inkCount: ink.length,
    filledCount: filled.length,
  };
}`;

let renderStarted = false;
async function measure() {
  const pw = await loadPlaywright();
  if (!pw) {
    err('--measure 无法加载 Playwright，请安装依赖（npm i -D playwright）');
    return;
  }
  const { chromium } = pw;
  const launchOpts = {};
  if (process.env.WU_PPT_EDGE) launchOpts.executablePath = process.env.WU_PPT_EDGE;
  let browser;
  try {
    browser = await chromium.launch(launchOpts);
  } catch {
    try {
      browser = await chromium.launch({ ...launchOpts, executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' });
    } catch (e) {
      err(`渲染测量启动浏览器失败，请安装 Chromium 或配置 WU_PPT_EDGE：${e.message}`);
      return;
    }
  }
  renderStarted = true;
  try {
    return await measurePages(browser);
  } finally {
    await browser.close();
  }
}

async function measurePages(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForTimeout(1200);
  // 先开低功耗：入场动效最长 .50s 延迟 + .55s 时长，不等它播完会采到中间态（截图 / 测量都会错）
  await page.evaluate(() => window.__setLowPowerMode?.(true, { persist: false }));
  await page.waitForTimeout(150);
  if (THEME_OVERRIDE) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, THEME_OVERRIDE);
    await page.waitForTimeout(300);
  }
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });

  const total = await page.evaluate('typeof total === "number" ? total : 0');
  if (!total) { err('渲染时 total 为 0，页面未正确初始化'); return; }

  if (total !== slides.length) {
    err(`渲染页数与静态页数不一致：${total} / ${slides.length}`);
    return;
  }
  const rows = [];
  for (let i = 0; i < total; i++) {
    await page.evaluate((n) => go(n, { force: true }), i);
    await page.waitForTimeout(650);
    // MEASURE_JS 是字符串。Playwright 把字符串当表达式求值，不会自动调用「长得像函数」的字符串，
    // 直接 evaluate(MEASURE_JS) 会得到 undefined（每页都报「渲染测量返回空」）。必须包成 IIFE 再执行。
    const m = await page.evaluate(`(${MEASURE_JS})()`);
    if (!m) { err(`p${i + 1} 渲染测量返回空`); continue; }
    rows.push({ no: i + 1, ...m });
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `p${String(i + 1).padStart(2, '0')}.png`) });
  }

  // 键盘冒烟
  await page.evaluate('go(0,{force:true})');
  await page.waitForTimeout(250);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  const afterRight = await page.evaluate('idx');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  const afterLeft = await page.evaluate('idx');
  if (afterRight !== 1 || afterLeft !== 0) err(`键盘翻页冒烟失败：→ 后 idx=${afterRight}（期望 1），← 后 idx=${afterLeft}（期望 0）`);

  log('\n渲染测量（1920×1080）');
  log('  页  layout             裸露画布  行墨迹  列墨迹  纵向空白  横向空白  裁切');
  rows.forEach((r) => {
    log(
      `  ${String(r.no).padStart(2)}  ${(r.layout || '-').padEnd(18)} ` +
      `${(r.bareRatio * 100).toFixed(0).padStart(6)}%  ${(r.inkRowRatio * 100).toFixed(0).padStart(5)}%  ` +
      `${(r.inkColRatio * 100).toFixed(0).padStart(5)}%  ${String(r.vGap).padStart(7)}px  ` +
      `${String(r.hGap).padStart(7)}px  ${r.clippedCount ? String(r.clippedCount).padStart(3) + ' 处' : '  无'}`
    );
  });

  const seenMetrics = new Map();
  for (const row of rows) {
    for (const {key,value} of row.metrics) {
      if (!seenMetrics.has(key)) seenMetrics.set(key, new Map());
      const entries = seenMetrics.get(key);
      if (!entries.has(value)) entries.set(value, new Set());
      entries.get(value).add(row.no);
    }
  }
  for (const [key, values] of seenMetrics) {
    if (values.size < 2) continue;
    const where = [...values].map(([value, numbers]) =>
      [...numbers].map(n => `p${n}`).join('、') + '「' + value + '」').join('，');
    warn(`同一指标「${key}」出现多个值：${where}。请核对口径。`);
  }

  rows.forEach((r) => {
    const isSpecial = ['cover', 'section', 'ending'].includes(r.layout);
    if (!isSpecial && r.visibleTitle && r.title.trim().replace(/\s+/g, ' ') !== r.visibleTitle) {
      warn(`p${r.no} 标题与页面元数据不同：屏幕「${r.visibleTitle}」，元数据「${r.title}」`);
    }
    for (const duplicate of r.duplicateText) warn(`p${r.no} 同一内容块内有重复文字「${duplicate}」`);
    for (const names of r.overlaps) err(`p${r.no} 组合版式卡片重叠：「${names.join('」与「')}」`);
    if (r.clippedCount) {
      r.clipped.slice(0, 4).forEach((c) => err(`p${r.no} 元素溢出画布 ${c.px}px：${c.tag}.${c.cls}「${c.txt}」`));
    }
    (r.bodyClips || []).forEach((c) => {
      const parts = [];
      if (c.dy > 4) parts.push(`纵向 ${c.dy}px`);
      if (c.dx > 4) parts.push(`横向 ${c.dx}px`);
      err(`p${r.no} 内容被 .${c.cls || 'body'} 裁掉 ${parts.join(' / ')} —— 压缩间距 / 字号，或拆页；不要靠 overflow:hidden 藏内容`);
    });
    if (isSpecial) return;
    // 裸露画布 = 直接看到页面背景的面积比例。页面自身 padding（上下 64px + 左右 96px）约占 21%，
    // 所以阈值定在 32%，超过说明内容区没填满。
    if (r.bareRatio > 0.32) {
      warn(`p${r.no}（${r.layout}）裸露画布 ${(r.bareRatio * 100).toFixed(0)}%，内容页留白过多` +
           `（阈值 32%）—— 优先增大字号 / 让卡片、图片、表格拉伸填满内容区，或补充要点`);
    }
    // 卡片内部的大段空白（裸露画布测不到：卡片底色不算裸露）——纵向连续空白带 > 360px 就报
    if (r.vGap > 360) {
      warn(`p${r.no}（${r.layout}）纵向有 ${r.vGap}px 连续空白带（y≈${r.vGapAt}）` +
           ` —— 卡片没撑满：增大字号、把要点写成完整句子，或用 .keybar.to-bottom 贴底收口`);
    }
  });
  notes.push('渲染测量已开启低功耗模式（跳过入场动效，采样最终版式）');

  if (consoleErrors.length) {
    consoleErrors.slice(0, 10).forEach((e) => err(`控制台错误：${e}`));
  } else {
    notes.push('渲染测量：零控制台错误');
  }
  const clippedPages = rows.filter((r) => r.clippedCount).length;
  notes.push(`渲染测量：${rows.length} 页，${clippedPages} 页有裁切`);
  return rows.length === total;
}

/* ---------------- 输出 ---------------- */
(async () => {
  const failedSince = (e, w) => errors.length > e || (STRICT && warnings.length > w);
  const staticFailed = failedSince(0, 0);
  let renderStatus = '未请求渲染';
  let renderPassed = false;
  if (MEASURE) {
    const e = errors.length, w = warnings.length;
    let complete = false;
    try {
      complete = await measure();
    } catch (error) {
      err(`渲染测量异常：${error.message}`);
    }
    renderPassed = complete && !failedSince(e, w);
    renderStatus = !renderStarted ? '渲染未执行' : !complete ? '渲染未完成' :
      renderPassed ? '渲染检查通过' : '渲染检查未通过';
  }

  log(`\n文件：${path.resolve(file)}`);
  log(`主题：${theme ?? '(缺失)'}　页数：${slides.length}`);
  notes.forEach((n) => log(`· ${n}`));

  if (warnings.length) {
    console.log(`\n警告 ${warnings.length} 条`);
    warnings.forEach((w, i) => console.log(`  ${i + 1}. ${w}`));
  }
  if (errors.length) {
    console.log(`\n错误 ${errors.length} 条`);
    errors.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  }

  const failed = staticFailed || (MEASURE && !renderPassed);
  console.log(
    `\n${failed ? '✗ 未通过' : '✓ 通过'}：静态检查${staticFailed ? '未通过' : '通过'}，${renderStatus}，${slides.length} 页，` +
    `${errors.length} 错误，${warnings.length} 警告`
  );
  process.exit(failed ? 1 : 0);
})();
