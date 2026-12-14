#!/usr/bin/env node
/**
 * export-pdf.mjs —— 把 wu-html-ppt 的 deck 导出为 PDF（每页一张 1920×1080）
 *
 * 用法：
 *   node scripts/export-pdf.mjs <deck.html> [--out 输出.pdf] [--theme zju|swiss|seminar|paper|whiteprint] [--shots 输出目录]
 *
 * 做了什么：
 *   1. 起一个本地静态服务（Google Fonts / 本地 woff2 / 图片都要走 HTTP）
 *   2. 等字体加载完，开启低功耗模式 —— 模板入场动效是 animation-fill-mode: both，
 *      不关掉的话当前页内容会以 opacity:0 进 PDF
 *   3. 用模板自带的 @media print 规则（.slide 变 block + break-after:page）直接 page.pdf()
 *   4. 可选 --shots：顺便每页截一张 PNG（方便贴到 Word / 飞书）
 *
 * 依赖：Node 侧需要 playwright（npm i -D playwright）。没有的话用 scripts/export_pdf.py（Python + Edge）。
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--'));
const val = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const THEME = val('--theme');
const OUT = val('--out');
const SHOTS = val('--shots');

if (!file || !existsSync(file)) {
  console.error('用法: node scripts/export-pdf.mjs <deck.html> [--out 输出.pdf] [--theme zju|swiss|seminar|paper|whiteprint] [--shots 目录]');
  process.exit(1);
}
const htmlPath = path.resolve(file);
const outPdf = path.resolve(OUT || htmlPath.replace(/\.html?$/i, '.pdf'));
const root = path.dirname(htmlPath);

/* ---- 1. 静态服务 ---- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  let body = null;
  try {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const fp = rel === '/' ? htmlPath : path.join(root, rel);
    body = readFileSync(fp);   // 先读文件再发响应头：读失败时还没发头，才能回 404
  } catch { /* 走下面的 404 */ }
  if (body) {
    const ext = path.extname(req.url.split('?')[0]).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/html; charset=utf-8' });
    res.end(body);
  } else {
    // 浏览器会自动请求 /favicon.ico 之类的资源，404 必须能正常返回，否则进程会因重复 writeHead 崩溃
    res.writeHead(404);
    res.end('not found');
  }
});
const port = await new Promise((r) => server.listen(0, '127.0.0.1', () => r(server.address().port)));

/* ---- 2. 找 playwright（先本地 node_modules，再全局） ---- */
let pw = null;
for (const req of [createRequire(import.meta.url), createRequire(pathToFileURL(path.join(process.cwd(), 'package.json')).href)]) {
  try {
    const mod = await import(pathToFileURL(req.resolve('playwright')).href);
    pw = mod.default || mod; break;
  } catch { /* 下一个解析根 */ }
}
if (!pw) {
  server.close();
  console.error('✗ 未找到 playwright。二选一：\n  1) 在 deck 目录 npm i -D playwright\n  2) 改用 Python 版：python scripts/export_pdf.py <deck.html>');
  process.exit(1);
}

let browser;
try { browser = await pw.chromium.launch({ channel: 'msedge' }); }   // 优先用系统 Edge，省掉下载 chromium
catch { browser = await pw.chromium.launch(); }

try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.evaluate((t) => {
    if (t) document.documentElement.dataset.theme = t;
    window.__setLowPowerMode?.(true, { persist: false });
  }, THEME);
  await page.waitForTimeout(200);

  const total = await page.evaluate(() => document.querySelectorAll('.slide').length);
  console.log(`  共 ${total} 页${THEME ? `，主题 ${THEME}` : ''}`);

  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    for (let i = 0; i < total; i++) {
      await page.evaluate((n) => window.go?.(n, { force: true }), i);
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(SHOTS, `slide-${String(i + 1).padStart(2, '0')}.png`) });
    }
    console.log(`  ✓ PNG 已输出到 ${path.resolve(SHOTS)}`);
  }

  /* ---- 3. 打印成 PDF：依赖模板 @media print 的 .slide{break-after:page} ---- */
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: outPdf, width: '1920px', height: '1080px', printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  console.log(`  ✓ PDF 已输出到 ${outPdf}`);
} finally {
  await browser.close();
  server.close();
}
