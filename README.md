# ActionGameDesign.ByAI

AI驱动的动作游戏设计知识库：基于AI工作流整理GDC、CEDEC、Game AI Pro等专业游戏会议分享与原创方法论。AI未必全对，但足够高效——每篇文章都附有源链接与参考链接，供读者自行核实。

托管：GitHub Pages项目站（域名随仓库owner变化，不写死）。

技术栈：Astro 5 + 原生CSS Token（`light-dark()`）+ MDX（纯自定义轻量站点，零CSS框架冗余）。

## 文档与治理架构

本仓库严格遵循四层优先级，冲突时上位优先：

`INTENT.md` > `docs/*.md` > `AGENTS.md` > `Code`

- 长期目标、收录边界与合规约束：[INTENT.md](INTENT.md)（维护者主写，AI默认只读）
- 内容提取与复修规范：[docs/EXTRACTION.md](docs/EXTRACTION.md)
- 站点技术与界面规范：[docs/SITE.md](docs/SITE.md)
- AI协作入口与工作流：[AGENTS.md](AGENTS.md)

## 目录结构

```
INTENT.md                          # 顶层意图、边界与核心不变量
AGENTS.md                          # AI 协作入口、模型分工、工作流与防错红线
src/
├── content.config.ts              # Astro 内容集合注册（复用 lib/content-schema.mjs）
├── content/docs/                  # 唯一数据源（纯文本，一条目一 .mdx）
│   └── <章节>/<slug>.mdx          #   专属厂商目录或来源目录（gdc/cedec/gameaipro/other/ftg/notes）
├── assets/articles/<slugLeaf>/    # 每篇文章总览图 diagram.svg 与配图
├── lib/                           # 共享 schema、构建插件、元信息与客户端控制器
├── layouts/Base.astro             # 站点外壳（SEO/OG/favicon/异步字体/主题切换）
├── components/                    # 封面/核心观点/信息卡/总结回顾/延伸阅读/灯箱/页脚等
├── pages/                         # index.astro / index2.astro / [...slug].astro
└── styles/                        # tokens.css（单源双主题色板）/ global.css / home*.css
scripts/
├── validate.mjs                   # 全库一致性校验（治理文档/schema/目录/SVG/孤立资源/断链/重定向）
├── convert-xmind.mjs              # .xmind → Markdown 大纲（纯 Node 内置模块，跨平台）
└── convert-drawio.mjs             # .drawio → Markdown 大纲（兼容明文与 deflate 压缩格式）
docs/
├── EXTRACTION.md                  # 内容提取与复修规范
├── SITE.md                        # 站点技术架构与界面规范
├── PROMPTS.md                     # AI 整理条目提示词模板
├── KNOWLEDGE.md                   # 架构决策（ADR）与技术踩坑记录
├── scan-archive.md                # 已收录文章归档索引
└── scan-todo.md                   # 待办与深化队列
```

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 本地开发（默认 http://localhost:4321）
npm run validate     # 全库与治理文档一致性校验
npm run typecheck    # Astro + TypeScript 严格类型检查
npm run build        # 构建到 build/
```

## 迁移旧知识

旧的`.xmind` / `.drawio`源文件里，节点文字可被脚本批量提取（`convert-xmind.mjs`纯Node实现，无需`unzip`或WSL）：

```bash
node scripts/convert-xmind.mjs  path/to/foo.xmind  out.md
node scripts/convert-drawio.mjs path/to/bar.drawio out.md
```

提取出的Markdown大纲交给AI（或人工）按[docs/PROMPTS.md](docs/PROMPTS.md)模板整理成`.mdx`，审校后入库。图片内容需要具备视觉能力的模型转写，脚本无法提取。
