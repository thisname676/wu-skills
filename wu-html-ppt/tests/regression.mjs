// Run: node --test tests/regression.mjs (Playwright + Chromium or WU_PPT_EDGE)
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const template = join(root, 'assets/template.html');
const example = join(root, 'examples/image-acquisition-demo.html');
const validator = join(root, 'scripts/validate-deck.mjs');

test('static checks cannot stand in for requested rendering', t => {
  const dir = mkdtempSync(join(tmpdir(), 'wu-html-ppt-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(validator, join(dir, 'validate-deck.mjs'));
  const mock = join(dir, 'node_modules/playwright');
  mkdirSync(mock, { recursive: true });
  function run(module, args, status, expected) {
    writeFileSync(join(mock, 'index.js'), module);
    const result = spawnSync(process.execPath, ['validate-deck.mjs', template, '--quiet', ...args],
      { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, status, result.stdout + result.stderr);
    assert.match(result.stdout, expected);
  }
  const unavailable = "throw Error('Playwright unavailable')";
  run(unavailable, [], 0, /静态检查通过，未请求渲染/);
  run(unavailable, ['--measure'], 1, /静态检查通过，渲染未执行/);
  run("exports.chromium={launch:async()=>{throw Error('launch failed')}}",
      ['--measure'], 1, /静态检查通过，渲染未执行/);
  run("exports.chromium={launch:async()=>({newContext:async()=>{throw Error('interrupted')},close:async()=>{}})}",
      ['--measure'], 1, /静态检查通过，渲染未完成/);
});

test('presenter notes stay with the original page', async t => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ executablePath: process.env.WU_PPT_EDGE || undefined });
  t.after(() => browser.close());
  for (const file of [template, example].filter(existsSync)) {
    const page = await browser.newPage({ offline: true });
    await page.goto(pathToFileURL(file).href + '?mode=presenter');
    // One JS turn guarantees navigation happens before the debounce timer can run.
    const result = await page.evaluate(() => {
      const editor = document.getElementById('ppt-note-editor');
      const edit = value => { editor.value = value; editor.dispatchEvent(new Event('input')); };
      const key = i => 'wu-html-ppt-note:' + location.pathname + ':' + slides[i].dataset.slideId;
      edit('draft'); edit('first');
      document.getElementById('ppt-next').click();
      const saved = localStorage.getItem(key(0));
      const untouched = localStorage.getItem(key(1));
      edit('second');
      document.getElementById('ppt-prev').click();
      const restored = editor.value;
      edit('');
      go(1, { force: true });
      return [saved, untouched, restored, localStorage.getItem(key(0)), editor.value];
    });
    assert.deepEqual(result, ['first', null, 'first', '', 'second'], file);
    await page.waitForTimeout(400);
    await page.evaluate(() => go(0, {force:true}));
    assert.equal(await page.inputValue('#ppt-note-editor'), '');
    await page.evaluate(() => {
      const editor = document.getElementById('ppt-note-editor');
      editor.value = 'reload';
      editor.dispatchEvent(new Event('input'));
    });
    await page.reload();
    assert.equal(await page.inputValue('#ppt-note-editor'), 'reload');
    const retry = await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key.startsWith('wu-html-ppt-note:')) throw Error('storage full');
        return original.call(this, key, value);
      };
      const editor = document.getElementById('ppt-note-editor');
      editor.value = 'retry';
      editor.dispatchEvent(new Event('input'));
      go(1); go(0);
      const restored = editor.value, status = document.getElementById('ppt-saved').textContent;
      Storage.prototype.setItem = original;
      document.getElementById('ppt-exit').click();
      return [restored, status, localStorage.getItem('wu-html-ppt-note:' + location.pathname + ':' + slides[0].dataset.slideId)];
    });
    assert.equal(retry[0], 'retry');
    assert.match(retry[1], /未保存/);
    assert.equal(retry[2], 'retry');
    await page.close();
  }
});
