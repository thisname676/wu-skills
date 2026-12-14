#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
export_pdf.py —— 把 wu-html-ppt 的 deck 导出为 PDF（每页一张 1920×1080），Python 版。

与 export-pdf.mjs 功能一致，给「Node 没装 playwright」的环境用：只要 Python 装了 playwright、
系统有 Edge / Chrome 即可，不需要额外下载浏览器。

用法：
    python scripts/export_pdf.py <deck.html> [--out 输出.pdf] [--theme zju|swiss|seminar|paper|whiteprint] [--shots 目录] [--browser 浏览器路径]

流程：本地静态服务 → 等字体 → 开低功耗（避免入场动效把内容以 opacity:0 带进 PDF）
      → emulate print → page.pdf()，最后用 pymupdf 核对页数。
"""
import argparse
import functools
import http.server
import mimetypes
import os
import threading
from urllib.parse import quote

from playwright.sync_api import sync_playwright

CANDIDATE_BROWSERS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
]


def find_browser(explicit=None):
    if explicit:
        return explicit
    for p in CANDIDATE_BROWSERS:
        if os.path.exists(p):
            return p
    return None  # 交给 playwright 自带的 chromium


def serve(root: str, index: str):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
    http.server.SimpleHTTPRequestHandler.extensions_map.update({
        ".woff2": "font/woff2", ".woff": "font/woff", ".js": "application/javascript",
    })
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    rel = os.path.relpath(index, root).replace(os.sep, "/")
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/{quote(rel)}"


def main():
    ap = argparse.ArgumentParser(description="导出 wu-html-ppt deck 为 PDF")
    ap.add_argument("html")
    ap.add_argument("--out")
    ap.add_argument("--theme", choices=["zju", "swiss", "seminar", "paper", "whiteprint"])
    ap.add_argument("--shots", help="顺便输出每页 PNG 到此目录")
    ap.add_argument("--browser", help="浏览器可执行文件路径（默认自动找 Edge / Chrome）")
    a = ap.parse_args()

    html = os.path.abspath(a.html)
    if not os.path.exists(html):
        raise SystemExit(f"找不到文件：{html}")
    out = os.path.abspath(a.out or os.path.splitext(html)[0] + ".pdf")
    root = os.path.dirname(html)
    httpd, url = serve(root, html)

    exe = find_browser(a.browser)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.goto(url, wait_until="load")
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(800)
        page.evaluate(
            """(t) => { if (t) document.documentElement.dataset.theme = t;
                        window.__setLowPowerMode && window.__setLowPowerMode(true, { persist: false }); }""",
            a.theme,
        )
        page.wait_for_timeout(200)
        total = page.evaluate("() => document.querySelectorAll('.slide').length")
        print(f"  共 {total} 页" + (f"，主题 {a.theme}" if a.theme else ""))

        if a.shots:
            os.makedirs(a.shots, exist_ok=True)
            for i in range(total):
                page.evaluate("(n) => window.go && window.go(n, { force: true })", i)
                page.wait_for_timeout(250)
                page.screenshot(path=os.path.join(a.shots, f"slide-{i + 1:02d}.png"))
            print(f"  PNG 已输出到 {os.path.abspath(a.shots)}")

        page.emulate_media(media="print")
        page.pdf(path=out, width="1920px", height="1080px", print_background=True,
                 margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
        browser.close()
    httpd.shutdown()

    try:
        import fitz  # pymupdf，只用来核对页数
        with fitz.open(out) as doc:
            n = len(doc)
            r = doc[0].rect
            print(f"  PDF 已输出到 {out}")
            print(f"    页数 {n}（应为 {total}），首页 {r.width:.0f}×{r.height:.0f} pt，大小 {os.path.getsize(out) // 1024} KB")
            if n != total:
                raise SystemExit("  页数不一致：检查是否有 .slide 缺 data-layout 或 print CSS 被覆盖")
    except ImportError:
        print(f"  PDF 已输出到 {out}（未装 pymupdf，跳过页数核对）")


if __name__ == "__main__":
    main()
