# 本地字体目录

模板默认用 Google Fonts（`fonts.googleapis.com`）。国内网络不稳时，整个字体表可能超时回退，
校训和章节巨数会走样。这个目录是兜底：

- `fonts-local.css` 已被 `assets/template.html` 引用，里面为**有本地文件的字体**声明了 `@font-face`
- 已打包：`archivo-black-400.woff2`（18 KB，章节巨数）、`pt-serif-400.woff2`（32 KB）、`pt-serif-700.woff2`（29 KB）
- 没有本地文件的字体（Noto Sans SC / Ma Shan Zheng / Inter）不受影响，继续走 Google Fonts

## 要把中文字体也本地化

1. 到 https://fonts.google.com 搜索字体 → Download family，或用 `npx @fontsource/noto-sans-sc` 拿到 woff2
2. 把 woff2 放到本目录（文件名对应 `fonts-local.css` 里注释掉的那几条）
3. 取消 `fonts-local.css` 里对应 `@font-face` 的注释
4. 跑 `node scripts/validate-deck.mjs index.html --measure`，确认控制台无字体加载错误

中文 woff2 单字重通常 1–2 MB，按 unicode-range 切片的话文件更多；只在确实需要离线 / 内网演示时做。
