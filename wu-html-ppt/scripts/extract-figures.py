#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
wu-html-ppt 论文抽图 / 裁图脚本

从 PDF 里把插图抽出来，或按裁剪框把大图切成子图，供 PPT 的 .img-frame 使用。

依赖：PyMuPDF（fitz）、Pillow
    pip install pymupdf pillow

用法
----
1) 列出 PDF 里所有内嵌图片，看看能抽什么：
       python scripts/extract-figures.py paper.pdf --list

2) 抽取内嵌图片（按尺寸过滤掉小图标 / 装饰条）：
       python scripts/extract-figures.py paper.pdf --out figures

3) 抽取指定页的整页渲染图（内嵌图片质量差时用这个，dpi 越高越清晰）：
       python scripts/extract-figures.py paper.pdf --out figures --pages 3,5,7 --dpi 300

4) 按裁剪框切子图（crop.json 里写 name -> {src, box}）：
       python scripts/extract-figures.py --crops crop.json --src figures --out figures/crop

5) 一步到位：先抽整页图，再按裁剪框切：
       python scripts/extract-figures.py paper.pdf --out figures --pages 3,5,7 --dpi 300 \
              --crops crop.json --crop-out figures/crop

裁剪框坐标单位是**源图像素**，box = [left, top, right, bottom]。
写裁剪框时先跑 --list 或 --out 看整页图尺寸，再对着图量。
"""
import argparse
import json
import pathlib
import sys

try:
    import fitz  # PyMuPDF
except ImportError:
    sys.exit("缺少 PyMuPDF：pip install pymupdf")

try:
    from PIL import Image
except ImportError:
    sys.exit("缺少 Pillow：pip install pillow")


def list_images(pdf_path):
    """列出 PDF 内嵌图片。"""
    doc = fitz.open(pdf_path)
    total = 0
    print(f"{'页':>4}  {'序号':>4}  {'宽':>5}  {'高':>5}  {'格式':>6}  {'KB':>7}")
    for pno in range(doc.page_count):
        for i, info in enumerate(doc[pno].get_images(full=True)):
            xref = info[0]
            try:
                px = fitz.Pixmap(doc, xref)
            except Exception as e:  # 个别 PDF 的图片无法解码
                print(f"{pno + 1:>4}  {i:>4}  解码失败：{e}")
                continue
            if px.n - px.alpha > 3:
                px = fitz.Pixmap(fitz.csRGB, px)
            fmt = (info[7] or "png").lower()
            size_kb = len(px.tobytes(fmt if fmt in ("png", "jpeg") else "png")) // 1024
            print(f"{pno + 1:>4}  {i:>4}  {px.width:>5}  {px.height:>5}  {fmt:>6}  {size_kb:>7}")
            total += 1
    doc.close()
    print(f"\n共 {total} 张内嵌图片")


def extract_embedded(pdf_path, out_dir, min_side, prefix):
    """抽取内嵌图片。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(pdf_path)
    saved = 0
    for pno in range(doc.page_count):
        for i, info in enumerate(doc[pno].get_images(full=True)):
            xref = info[0]
            try:
                px = fitz.Pixmap(doc, xref)
            except Exception:
                continue
            if px.width < min_side or px.height < min_side:
                continue
            if px.n - px.alpha > 3:
                px = fitz.Pixmap(fitz.csRGB, px)
            name = f"{prefix}-p{pno + 1:02d}-{i:02d}.png"
            px.save(out_dir / name)
            print(f"  {name}  {px.width}x{px.height}")
            saved += 1
    doc.close()
    print(f"抽取 {saved} 张到 {out_dir}")


def render_pages(pdf_path, out_dir, pages, dpi, prefix):
    """把指定页整页渲染成图片。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(pdf_path)
    if not pages:
        pages = list(range(1, doc.page_count + 1))
    zoom = dpi / 72.0
    mat = fitz.Matrix(zoom, zoom)
    for pno in pages:
        if pno < 1 or pno > doc.page_count:
            print(f"  跳过越界页 {pno}")
            continue
        pix = doc[pno - 1].get_pixmap(matrix=mat)
        name = f"{prefix}-page{pno:02d}.png"
        pix.save(out_dir / name)
        print(f"  {name}  {pix.width}x{pix.height}")
    doc.close()


def load_crops(crop_file):
    """读取裁剪框配置。支持两种写法：
       {"name": {"src": "a.png", "box": [l,t,r,b]}}
       {"name": ["a.png", [l,t,r,b]]}
    """
    data = json.loads(pathlib.Path(crop_file).read_text(encoding="utf-8"))
    crops = {}
    for name, spec in data.items():
        if isinstance(spec, dict):
            crops[name] = (spec["src"], tuple(spec["box"]))
        else:
            crops[name] = (spec[0], tuple(spec[1]))
    return crops


def apply_crops(src_dir, crops, out_dir):
    """按裁剪框切子图。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    cache = {}
    ok = fail = 0
    for name, (fn, box) in crops.items():
        if fn not in cache:
            path = src_dir / fn
            if not path.exists():
                print(f"  ✗ {name}: 源图不存在 {path}")
                fail += 1
                continue
            cache[fn] = Image.open(path).convert("RGB")
        im = cache[fn]
        l, t, r, b = box
        if l >= r or t >= b:
            print(f"  ✗ {name}: 裁剪框无效 {box}")
            fail += 1
            continue
        # 越界时裁到图内并提示
        clipped = False
        if r > im.width or b > im.height:
            print(f"  ! {name}: 裁剪框 {box} 超出源图 {im.width}x{im.height}，已裁到边界")
            r, b = min(r, im.width), min(b, im.height)
            clipped = True
        c = im.crop((l, t, r, b))
        out = out_dir / f"{name}.png"
        c.save(out, optimize=True)
        flag = " (已裁边)" if clipped else ""
        print(f"  {name:28s} {c.width}x{c.height}  {out.stat().st_size // 1024} KB{flag}")
        ok += 1
    print(f"裁剪 {ok} 张成功，{fail} 张失败 → {out_dir}")
    return fail == 0


def main():
    ap = argparse.ArgumentParser(
        description="wu-html-ppt 论文抽图 / 裁图",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__.split("用法\n----\n", 1)[-1],
    )
    ap.add_argument("pdf", nargs="?", help="PDF 路径（--list / --out / --pages 需要）")
    ap.add_argument("--list", action="store_true", help="列出 PDF 内嵌图片")
    ap.add_argument("--out", help="输出目录")
    ap.add_argument("--pages", help="要渲染的页码，逗号分隔，如 3,5,7-9")
    ap.add_argument("--dpi", type=int, default=200, help="整页渲染 DPI（默认 200）")
    ap.add_argument("--min-side", type=int, default=120, help="抽取内嵌图时短边下限（默认 120px）")
    ap.add_argument("--prefix", default="fig", help="输出文件名前缀（默认 fig）")
    ap.add_argument("--crops", help="裁剪框 JSON")
    ap.add_argument("--src", help="裁剪源图目录（默认与 --out 相同）")
    ap.add_argument("--crop-out", help="裁剪输出目录（默认 <src>/crop）")
    args = ap.parse_args()

    if args.list:
        if not args.pdf:
            ap.error("--list 需要 PDF 路径")
        list_images(args.pdf)
        return

    ok = True
    if args.pdf and args.out:
        out_dir = pathlib.Path(args.out)
        if args.pages:
            pages = []
            for part in args.pages.split(","):
                part = part.strip()
                if "-" in part:
                    a, b = part.split("-", 1)
                    pages.extend(range(int(a), int(b) + 1))
                elif part:
                    pages.append(int(part))
            print(f"整页渲染（dpi={args.dpi}）")
            render_pages(args.pdf, out_dir, pages, args.dpi, args.prefix)
        else:
            print(f"抽取内嵌图片（短边 ≥ {args.min_side}px）")
            extract_embedded(args.pdf, out_dir, args.min_side, args.prefix)

    if args.crops:
        src_dir = pathlib.Path(args.src or args.out or ".")
        crop_out = pathlib.Path(args.crop_out or (src_dir / "crop"))
        print(f"按裁剪框切图：{args.crops}")
        ok = apply_crops(src_dir, load_crops(args.crops), crop_out)

    if not args.list and not args.out and not args.crops:
        ap.print_help()
        sys.exit(2)

    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
