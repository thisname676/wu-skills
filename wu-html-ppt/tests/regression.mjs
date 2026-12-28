// Run: node --test tests/regression.mjs (Playwright + Chromium or WU_PPT_EDGE)
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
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

test('E formats one field, reflows text and persists both save paths', async t => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ executablePath: process.env.WU_PPT_EDGE || undefined });
  const dir = mkdtempSync(join(tmpdir(), 'wu-ppt-editor-'));
  t.after(async () => {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  });
  for (const file of [template, example].filter(existsSync)) {
    const page = await browser.newPage({ offline: true });
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(file).href);
    const title = page.locator('.slide.active .cover-title');
    const tool = name => page.locator('[data-format="' + name + '"]');
    await page.keyboard.press('e');
    assert.ok(await tool('larger').isDisabled());
    await title.fill('甲乙');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await tool('break').click();
    assert.equal(await title.innerText(), '甲\n乙');
    await tool('wrap').click();
    assert.equal(await title.innerText(), '甲乙');
    const size = await title.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    await tool('larger').click();
    await tool('smaller').click();
    await tool('smaller').click();
    await tool('right').click();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    const check = async () => {
      assert.equal(await title.innerText(), '甲\n乙');
      assert.deepEqual(await title.evaluate(el => [el.style.fontSize, el.style.textAlign, el.style.whiteSpace]),
        [(size - 1) + 'px', 'right', 'normal']);
    };
    await check();
    const copy = join(dir, 'copy.html');
    const download = page.waitForEvent('download');
    await page.click('#editSaveCopy');
    await (await download).saveAs(copy);

    // Simulate a linked disk file without giving the browser access to the checkout.
    const saved = await page.evaluate(async original => {
      let disk = original, pending;
      window.showOpenFilePicker = async () => [{
        name: 'test.html', getFile: async () => new Blob([disk]),
        requestPermission: async () => 'granted',
        createWritable: async () => ({
          write: async value => { pending = value; },
          close: async () => { disk = pending; }
        })
      }];
      await editor.linkOriginal();
      document.getElementById('editFold').click();
      document.dispatchEvent(new KeyboardEvent('keydown', {key:'s', ctrlKey:true, cancelable:true}));
      while (editor.pending) await new Promise(resolve => setTimeout(resolve, 10));
      return disk;
    }, readFileSync(file, 'utf8'));
    const linked = join(dir, 'linked.html');
    writeFileSync(linked, saved);
    for (const target of [copy, linked]) {
      await page.goto(pathToFileURL(target).href);
      await check();
      assert.equal(await page.locator('[contenteditable=true]').count(), 0);
      await page.keyboard.press('e');
      assert.ok(await tool('break').isDisabled());
      await title.click();
      await page.evaluate(() => go(1));
      assert.ok(await tool('break').isDisabled());
    }
    await page.close();
  }
});

test('custom fields, inline emphasis and table cells keep their structure', async t => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ executablePath: process.env.WU_PPT_EDGE || undefined });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 800, height: 450 } });
  page.setDefaultTimeout(4000);
  const html = readFileSync(template, 'utf8').replace(/<h1 class="cover-title">.*?<\/h1>/,
    '<div class="cover-title" data-editable>峰<br><em>面积</em></div>' +
    '<table class="t"><tr><td>alpha<br>beta</td></tr></table><p data-editable data-no-edit>固定</p>');
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  await page.keyboard.press('e');
  const custom = page.locator('.slide.active [data-editable]').first();
  await custom.focus();
  await page.click('[data-format="wrap"]');
  assert.equal(await custom.innerHTML(), '峰<em>面积</em>');
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  assert.equal(await custom.locator('br').count(), 1);
  await page.click('[data-format="wrap"]');
  assert.equal(await custom.innerHTML(), '峰<em>面积</em>');
  await custom.evaluate(el => {
    el.innerHTML = '<span class="kb">甲<br>乙</span><span data-no-edit>丙<br>丁</span>';
  });
  await page.click('[data-format="wrap"]');
  assert.equal(await custom.locator('.kb').innerHTML(), '甲乙');
  assert.equal(await custom.locator('[data-no-edit]').innerHTML(), '丙<br>丁');
  const cell = page.locator('.slide.active td').first();
  await cell.focus();
  await page.click('[data-format="center"]');
  await page.click('[data-format="wrap"]');
  assert.equal(await cell.innerText(), 'alpha beta');
  assert.equal(await cell.evaluate(el => el.style.textAlign), 'center');
  assert.equal(await page.locator('[data-no-edit][contenteditable=true]').count(), 0);
  assert.ok(await page.evaluate(() => document.querySelector('.edit-file-tools').getBoundingClientRect().right <= innerWidth));
});

test('compact editor, title alignment and exact break round-trips', async t => {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ executablePath: process.env.WU_PPT_EDGE || undefined });
  t.after(() => browser.close());
  for (const file of [template, example].filter(existsSync)) {
    const page = await browser.newPage({ offline: true, viewport: { width: 800, height: 450 } });
    page.setDefaultTimeout(5000);
    await page.goto(pathToFileURL(file).href);
    const isDemo = file === example;
    await page.evaluate(i => { window.__setLowPowerMode(true, {persist:false}); go(i); }, isDemo ? 1 : 2);
    await page.keyboard.press('e');
    const tool = action => page.locator('[data-format="' + action + '"]');
    const fold = page.locator('#editFold');
    const title = page.locator('.slide.active .title-h2');
    const x = () => title.evaluate(el => {
      const r = document.createRange();
      r.selectNodeContents(el);
      return r.getBoundingClientRect().left;
    });
    await page.waitForFunction(() => document.querySelector('#deckStage').getBoundingClientRect().bottom <=
      document.querySelector('.edit-file-tools').getBoundingClientRect().top);
    await page.click('.slide.active .conclusion');
    await title.click();
    const left = await x();
    await tool('center').click();
    const center = await x();
    await tool('right').click();
    assert.ok(left < center && center < await x());
    if (isDemo) {
      assert.equal(await page.locator('.slide.active .demo-body p[contenteditable="true"]').count(), 6);
      await page.click('.slide.active .demo-body p >> nth=0');
      assert.ok(await tool('larger').isEnabled());
    }
    for (const [word, action] of [['79', 'break'], ['F1', 'Enter'], ['Qwen4', 'Shift+Enter'], ['OmniChem', 'break']]) {
      await title.fill(word);
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowRight');
      await fold.click();
      assert.ok(await page.locator('#editCommands').isHidden());
      assert.ok(await page.locator('#editLinkFile').isHidden());
      assert.ok(await page.locator('#editDirty').isVisible());
      await fold.click();
      if (action === 'break') await tool(action).click();
      else await page.keyboard.press(action);
      assert.equal(await title.innerText(), word[0] + '\n' + word.slice(1));
      await tool('wrap').click();
      assert.equal(await title.textContent(), word);
    }
    await fold.click();
    await page.evaluate(() => go(0));
    assert.equal(await fold.getAttribute('aria-expanded'), 'false');
    await page.locator('.slide.active .cover-title').fill('折叠后仍可编辑');
    const result = await page.evaluate(() => {
      const root = document.documentElement.cloneNode(true);
      return editor.editedHtml(root).includes('折叠后仍可编辑');
    });
    assert.ok(result);
    await page.close();
  }
});
