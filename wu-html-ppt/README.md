# wu-html-ppt

用你熟悉的智能体，把论文、实验结果或课题进展做成一份 16:9 的 HTML 幻灯片。做好后用浏览器打开，就能改文字、看讲稿、投屏演讲。

![示例结果页，左侧比较两种照明条件下的识别准确率，右侧解释数据](examples/preview.png)

[下载四页示例 HTML](examples/image-acquisition-demo.html)，用浏览器打开后按方向键翻页。示例使用模拟数据。

## 把 Skill 交给智能体

下载完整的 `wu-html-ppt` 文件夹。里面的 [SKILL.md](SKILL.md) 说明制作流程，`assets/` 放模板和字体，`references/` 放版式和示例，`scripts/` 放打包、检查和导出工具。

- **有 Skill 导入功能**，按平台的安装方式导入整个目录，在对话里点名使用 `wu-html-ppt`。
- **能读写项目文件**，把目录和汇报素材放进同一个工作区，直接用下面这段话开个头。
- **只能上传附件**，可以先上传 `SKILL.md` 和汇报素材，让智能体帮你整理逐页稿。若平台还支持解压附件和生成文件，可以把整个目录打包上传，继续制作 HTML。

> 请先读 `wu-html-ppt/SKILL.md`。我要用这篇论文做一次 15 分钟的组会分享，听众还没读过原文。请优先用论文里的图，逐页列出屏幕上写什么、用哪张图、按什么顺序讲。等我改完逐页稿，再用风格 3 做成 HTML。

逐页稿可以直接改。比如把两页合成一页，在图旁边补一句对照组怎么设，或把一段推导移到讲者备注。已有成稿时，把最后保存的 HTML 交给智能体，告诉它要改哪几页。

## 风格与版式

风格管字体和配色，版式管图文摆放。比如想在左边放论文原图，右边用三张卡片解释，可以直接说“风格 3，左图右三卡”。五套风格共用 [20 种版式](references/layouts.md)。

| 风格 | 页面特点 |
| --- | --- |
| 1 · `zju` | 浅色背景、圆角卡片，重点结论用浅橙色突出 |
| 2 · `swiss` | 白底、细线、直角网格，主要靠字号和字重区分层次 |
| 3 · `seminar` | 浅蓝灰底，图表和解说紧凑排在一起 |
| 4 · Academic Paper (`paper`) | 暖白底、衬线标题，适合讲论文原图和实验结果 |
| 5 · Engineering Whiteprint (`whiteprint`) | 深蓝线框、浅蓝表头，适合讲设备结构和工艺参数 |

## 改稿和演讲

用 Edge 或 Chrome 打开 HTML，按 `E` 进入编辑模式。第一次保存时，点「关联原文件」，选中正在编辑的 HTML，再按 `Ctrl+S`。也可以用「另存为」保留一份副本。部分版式还可以调栏宽、把主图改为通栏，或暂时收起一张侧栏卡片。

点底栏左侧的「收起」，即可隐藏文字、版式和文件操作，点「展开」恢复。收起后仍能编辑文字，按 `Ctrl+S` 可保存到已关联的文件。按钮上的橙色圆点表示有改动尚未写回原文件。

点一下要改的标题、正文、图注或表格单元格，编辑栏就会显示当前字号。用「字−」「字＋」每次调整 1 px，或选择左对齐、居中、右对齐。字号和对齐作用于整个文本块。把光标放在要断行的位置，按回车或点「插入换行」。想让文字随宽度重新排列时，点「自动换行」清除这一块里的手动断行。改完后检查文字是否超出页面。

保存后按 `P` 打开演讲者视图。将观众窗口拖到投影屏上，自己的屏幕就能同时看到当前页、下一页、讲稿和计时器。

## 打包和导出

要把幻灯片发给别人，可以让智能体把图片、样式和本地字体打包进单个 HTML，或导出 PDF。打开打包好的 HTML 只需要浏览器。

制作时，打包和静态检查需要 Node.js。从论文 PDF 抽图需要 Python、PyMuPDF 和 Pillow。逐页截图、检查排版和导出 PDF 还会用到 Playwright 和浏览器。[脚本用法](SKILL.md#工作流) · [检查清单](references/checklist.md)

## 致谢

这套工具借鉴了三个开源项目，感谢原作者分享代码和设计思路。

- **html-ppt-skill** 提供了将主题样式与页面结构分开管理的思路，也为逐页规划流程提供了参考。[项目](https://github.com/lewislulu/html-ppt-skill) · [MIT](https://github.com/lewislulu/html-ppt-skill/blob/main/LICENSE)
- **guizang-ppt-skill** 是双窗口演讲者视图的代码来源。这里做了移植和适配，交付前的检查清单也参考了这个项目。[项目](https://github.com/op7418/guizang-ppt-skill) · [AGPL-3.0](https://github.com/op7418/guizang-ppt-skill/blob/main/LICENSE)
- **frontend-slides** 提供了固定 16:9 画布、浏览器内编辑和翻页动效的实现参考。[项目](https://github.com/zarazhangrui/frontend-slides) · [MIT](https://github.com/zarazhangrui/frontend-slides/blob/main/LICENSE)

本项目采用 [AGPL-3.0](LICENSE)。代码与字体的来源和许可见 [第三方声明](THIRD_PARTY_NOTICES.md)。
