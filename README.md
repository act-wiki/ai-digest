# ActionGameDesign.ByAI

**AI 驱动的动作游戏设计知识库**：基于 AI 工作流整理动作游戏设计知识，内容多来自 GDC、CEDEC、Game AI Pro 等专业游戏会议与原创方法论。AI 不一定全对，但足够高效——每篇文章都附有源链接与参考链接，供读者自行核实。

托管：GitHub Pages 项目站（域名随仓库 owner 变化，不写死）。

技术栈：**Astro 5 + Tailwind CSS v4 + @tailwindcss/typography + MDX**（纯自定义站点）。

## 目录结构

```
src/
├── content.config.ts              # Astro 内容集合注册（复用 lib/content-schema.mjs）
├── content/docs/                  # 唯一数据源（纯文本，一条目一 .mdx）
│   └── <章节>/<slug>.mdx          #   按专属厂商目录或来源目录（gdc/cedec/gameaipro/other/ftg/notes）
├── assets/articles/<slugLeaf>/    # 每篇文章总览图 diagram.svg 与配图
├── lib/
│   ├── content-schema.mjs         # 构建与校验共用的 zod 契约、分类/标签与厂商目录映射
│   ├── rehype-article-cards.mjs   # 构建期观点卡片与设计自查包裹插件
│   ├── relative-paths.mjs         # 构建后站内根路径转相对路径集成
│   ├── base-client.ts             # ViewTransitions、主题切换、返回顶部与 PV 缓存
│   ├── home-controller.ts         # 首页时间/分类 FLIP 切换与 URL 参数同步
│   ├── article-interactions.ts    # 文章目录、阅读进度、灯箱与键盘交互
│   ├── related-articles.ts        # 延伸阅读静态推荐算法
│   └── scrollspy.ts               # 渐进增强滚动高亮与溢出容器自动跟随
├── layouts/Base.astro             # 站点外壳（SEO/OG/favicon/异步字体/主题切换）
├── components/
│   ├── ArticleCover.astro         # 文章封面头部
│   ├── ArticleRecap.astro         # 一句话总结与一图流回顾区块（#summary-recap）
│   ├── Hook.astro                 # 核心观点卡片
│   ├── ImageLightbox.astro        # 全屏图片放大灯箱
│   ├── InfoCard.astro             # 来源与参考信息卡
│   ├── RelatedArticles.astro      # 延伸阅读推荐卡
│   ├── SiteFooter.astro           # 响应式网格对齐页脚
│   ├── SourceMeta.astro           # 共用来源元信息
│   └── TaxonomyRow.astro          # 主分类与受控短标签行
├── pages/
│   ├── index.astro                # 主页（时间轴 + 类别/来源/厂商分组切换）
│   ├── index2.astro               # 自用文章总表页面（noindex）
│   └── [...slug].astro            # 文章详情页（动态路由）
└── styles/
    ├── tokens.css                 # 设计 token（light-dark() 单源双主题色板）★ 调视觉优先改这里
    ├── global.css                 # Tailwind + 基础样式 + 正文 .prose / 卡片样式
    ├── home.css                   # 首页英雄区与卡片网格样式
    └── home-nav.css               # 首页导览轴、吸顶切换条与分段开关样式
scripts/
├── validate.mjs                   # 全库一致性校验（schema/目录/SVG水印/归档/重定向）
├── convert-xmind.mjs              # .xmind → Markdown 大纲（纯 Node 内置模块，跨平台）
└── convert-drawio.mjs             # .drawio → Markdown 大纲
AGENTS.md                          # AI 贡献约定（入口）
docs/
├── EXTRACTION.md                  # 内容提取与沉淀规范
├── PROMPTS.md                     # AI 整理条目提示词模板
├── KNOWLEDGE.md                   # 关键知识与决策记录
├── scan-archive.md                # 已收录文章归档索引
└── scan-todo.md                   # 待办与深化队列
```

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 本地开发（http://localhost:4321）
npm run build        # 构建到 dist/
npm run validate     # 全库一致性校验
```

## 内容模型

每条一个 `.mdx`，完整字段契约见 `src/lib/content-schema.mjs`、`AGENTS.md` 和 [`docs/EXTRACTION.md`](docs/EXTRACTION.md)：

- **信息密度分层**：`article.insight`（Hook，1 句结论）· 正文（Details）· `article.summary`（文末一句话总结）· `diagram.svg`（一图流总览）。
- **受控分类与标签**：`article.category`（6 选 1）+ `article.tags`（22 词受控表选 1~2 个且图标严格对应）。
- **发布与署名**：仅收录 `status: done`，`generation` 为无日期纯字符串。

## 设计 token（CSS 架构）

所有视觉决策集中在 `src/styles/tokens.css` 的 CSS 变量里，采用原生 `light-dark()` 单源维护浅色（晨雾暖纸）与深色（暮夜星云）两套主题：

- 颜色：`--bg` `--ink` `--muted` `--line` `--primary` `--accent`
- 圆角：`--r-card`（卡片 18px）`--r-pill`（胶囊 999px）
- 字体：`--font-serif`（LXGW WenKai 异步非阻塞加载）`--font-sans`（正文）
- 阴影：`--shadow-card` `--shadow-card-hover`

## 迁移旧知识

旧的 `.xmind` / `.drawio` 源文件里，节点文字可被脚本批量提取（`convert-xmind.mjs` 纯 Node 实现，无需 `unzip` 或 WSL）：

```bash
node scripts/convert-xmind.mjs  path/to/foo.xmind  out.md
node scripts/convert-drawio.mjs path/to/bar.drawio out.md
```

提取出的 Markdown 大纲交给 AI（或人工）按 [`docs/PROMPTS.md`](docs/PROMPTS.md) 模板整理成 `.mdx`，审校后入库。**图片内容**需要具备视觉能力的模型转写，脚本无法提取。
