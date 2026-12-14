import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const mediaTypes = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const remote = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;
const isLocal = (url) => url && !remote.test(url) && !url.startsWith('#');

function assetUrl(url, directory) {
  if (!isLocal(url)) return url;
  const file = path.resolve(directory, decodeURIComponent(url));
  const type = mediaTypes[path.extname(file).toLowerCase()];
  if (!type) throw new Error(`Unsupported embedded asset: ${url}`);
  return `data:${type};base64,${readFileSync(file).toString('base64')}`;
}

function inlineCss(css, directory) {
  return css.replace(/\/\*[\s\S]*?\*\/|url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/g,
    (match, quoted, single, bare) => {
      const url = quoted ?? single ?? bare;
      return isLocal(url) ? `url("${assetUrl(url, directory)}")` : match;
    });
}

function pack(input, output) {
  const directory = path.dirname(input);
  let deck = readFileSync(input, 'utf8')
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi,
      (block, css) => block.replace(css, () => inlineCss(css, directory)))
    .replace(/<link\b[^>]*>/gi, (tag) => {
      const href = tag.match(/\bhref=(["'])(.*?)\1/i)?.[2];
      if (!href) return tag;
      if (/^https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/|$)/i.test(href)) return '';
      if (!isLocal(href) || !/\brel=(["'])stylesheet\1/i.test(tag)) return tag;
      const file = path.resolve(directory, decodeURIComponent(href));
      return `<style>\n${inlineCss(readFileSync(file, 'utf8'), path.dirname(file))}\n</style>`;
    })
    .replace(/<img\b[^>]*>/gi, (tag) => tag.replace(
      /\bsrc=(["'])(.*?)\1/i,
      (_, quote, url) => `src=${quote}${assetUrl(url, directory)}${quote}`,
    ));
  deck = deck.replace(/<!-- 本地字体兜底[^>]*-->/,
    '<!-- 已内嵌可用字体，其他字形使用本机字体。 -->');
  writeFileSync(output, deck, { encoding: 'utf8', flag: 'wx' });
  console.log(`Packed ${output}`);
}

const [source, destination, ...extra] = process.argv.slice(2);
if (!source || !destination || extra.length) {
  console.error('Usage: node pack-deck.mjs <source.html> <packed.html>');
  process.exitCode = 1;
} else {
  try {
    pack(path.resolve(source), path.resolve(destination));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
