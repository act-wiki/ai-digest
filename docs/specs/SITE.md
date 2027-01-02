# 站点技术架构与界面规范

> 文档层级：[AGENTS.md](../../AGENTS.md) > `docs/specs/*.md` > `Code`。本文件是站点模块规范（技术栈、路由、视觉Token、页脚规范、客户端交互及构建校验门禁的单一规范真源）；改动`src/`、`scripts/`、`astro.config.mjs`前须先更新本规范。

## 1. 技术栈与源码分层

采用Astro 5 + 原生CSS Token（`light-dark()`）+ MDX，零CSS框架（不引入Tailwind CSS），构建产物统一输出到根目录`build/`。

| 目录 / 文件 | 职责 |
|---|---|
| `src/content/docs/<章节>/<slug>.mdx` | 唯一内容数据源（一条目一文件，纯文本） |
| `src/assets/articles/<slugLeaf>/` | 文章总览图`diagram.svg`与配图（`<slugLeaf>`全库唯一） |
| `src/layouts/Base.astro` | 站点外壳（SEO/OG/favicon、异步字体、主题与氛围光、ClientRouter、返回顶部） |
| `src/pages/` | 路由入口：`index.astro`（首页）、`[...slug].astro`（文章详情页）、`index2.astro`（自用总表） |
| `src/components/` | 页面区块组件（`ArticleCover`、`ArticleRecap`、`Hook`、`InfoCard`、`ImageLightbox`、`RelatedArticles`、`SiteFooter`、`SourceMeta`、`TaxonomyRow`） |
| `src/lib/` | 共享schema（`content-schema.mjs`）、构建插件与元信息（`rehype-article-cards.mjs`、`relative-paths.mjs`、`site-meta.mjs`）及客户端控制器（`base-client.ts`、`home-*.ts`、`article-interactions.ts`、`lightbox.ts`、`scrollspy.ts`、`related-articles.ts`） |
| `src/styles/` | 设计Token（`tokens.css`）、全局与排版/打印样式（`global.css`）、首页样式（`home.css`、`home-nav.css`、`home-filter.css`） |
| `scripts/` | 全库校验门禁（`validate.mjs`）及本地源文件提取脚本（`convert-xmind.mjs`、`convert-drawio.mjs`） |

## 2. 页面路由与核心区块

- `/`（[index.astro](../../src/pages/index.astro)）：英雄区、按时间/按分类（类别·来源·厂商）导览轴、即时搜索与受控标签筛选抽屉（支持URL参数`?view=`/`?tag=`/`?q=`、`/`快捷键与FLIP重排）；各分组卡片水印序号自`01`重新计数。
- `/<section>/<slug>/`（[...slug.astro](../../src/pages/[...slug].astro)）：顶部阅读进度条、封面卡（分类与标签可反查首页筛选）、`Hook`、`InfoCard`、`rehype-article-cards.mjs`自动包裹的`.article-point`正文卡片、`#summary-recap`（`ArticleRecap`：先一句话总结、后`diagram.svg`）、右对齐`generation`、4篇静态推荐`RelatedArticles`、桌面sticky目录/窄屏折叠目录、`ImageLightbox`全屏图片灯箱。
- `/index2/`（[index2.astro](../../src/pages/index2.astro)）：自用文章总表导出视图，须带`noindex, nofollow`。

## 3. 视觉Token、双主题与打印规范

- 色板唯一真源：[tokens.css](../../src/styles/tokens.css)，使用原生`light-dark()`单源维护浅色「晨雾暖纸」与深色「暮夜星云」双主题。默认跟随系统，支持手动切换（`[data-theme="light"|"dark"]`）。
- 几何与排版：圆角统一`--r-card: 18px`、`--r-pill: 999px`；正文阅读宽`880px`、首页内容宽`1080px`；卡片与页脚内部分隔线统一使用`1px dashed var(--line)`；衬线字体`LXGW WenKai`异步非阻塞加载。
- 深色SVG反相：对正文与总览图浅底SVG统一应用`invert(0.91) hue-rotate(180deg)`，正文规则置于全局[global.css](../../src/styles/global.css)（同时匹配`.svg`后缀与dev模式`f=svg`），总览图规则置于[ArticleRecap.astro](../../src/components/ArticleRecap.astro)。
- 打印保护：`@media print`强制回退浅色纸面色板，移除毛玻璃、阴影与SVG反相滤镜，隐藏导航/主题切换/返回顶部/灯箱/延伸阅读等非正文控件，防止标题与卡片/表格/图表跨页截断。

## 4. 站点页脚与版权声明规范

实现文件：[SiteFooter.astro](../../src/components/SiteFooter.astro)与[site-meta.mjs](../../src/lib/site-meta.mjs)。

- 对齐方式：跟随`footerAlign`（`home`/`article`/`center`）与主内容列网格对齐，避免中宽桌面端错位。
- 更新日期：`site-meta.mjs`在构建期单例执行`git`（避免百余页面重复派生子进程），输出中文日期格式`${y}年${m}月${d}日`。
- 固定五段全中文结构（项间统一用` · `分隔，并保留对应脚本挂钩）：
  1. `作者：jskyzero · 喜欢本项目？点个 Star 吧！`（`jskyzero`链至`https://github.com/jskyzero`；`点个 Star`链至`repoUrl`，保留`data-repo-suffix=""`）
  2. `最近更新：YYYY年M月D日 · 访问量：<pv>`（日期链至`{repoUrl}/commits/master`，保留`data-repo-suffix="/commits/master"`、`#visit-count`、`#busuanzi_value_site_pv`）
  3. `由AI工作流编纂 · 基于Astro构建 · 托管于GitHub Pages`（`AI工作流`链至`{repoUrl}/blob/master/AGENTS.md`并保留`data-repo-suffix="/blob/master/AGENTS.md"`；`Astro`链至`https://astro.build`；`GitHub Pages`链至`https://pages.github.com`）
  4. `© 2017-{endYear} 设计者笔记 · 原创整理文稿、图表与站点代码保留权利`（`设计者笔记`链至`https://design.jskyzero.com/`；`endYear = Math.max(2027, currentYear)`）
  5. 非商业教学与研究声明（`.footer-disclaimer`）：上边框`1px dashed var(--line)`、字号`12px`、行高`1.75`、`overflow-wrap: anywhere`，不降透明度以保障浅/深色对比度；附`mailto:jskyzero@outlook.com`（不加`target="_blank"`）。

## 5. 客户端交互、路径自适应与校验门禁

- 客户端外壳（[base-client.ts](../../src/lib/base-client.ts)）：基于Astro `ClientRouter`，在`astro:before-swap`同步主题、预排首页布局、挂接主角卡片`view-transition-name`并归一化相对资源路径；`setRepoLinks()`在`*.github.io`下自动将带`data-repo-suffix`的链接重写至当前fork仓库；通过`MutationObserver`监听并跨页回填不蒜子PV。
- 导览轴与目录（[scrollspy.ts](../../src/lib/scrollspy.ts)）：支持原生`scroll-target-group: auto`时不叠加JS`.active`类；溢出容器随阅读进度自动微调滚入可视区。
- 路径自适应与重定向：[astro.config.mjs](../../astro.config.mjs)启用`build.inlineStylesheets: 'always'`与[relative-paths.mjs](../../src/lib/relative-paths.mjs)，构建后把HTML中所有站内根路径转为相对路径，支持任意域名与子目录部署。目录迁移必须在`redirects`中一步直达最终地址，禁止链式跳转。
- 本地与CI门禁（[deploy.yml](../../.github/workflows/deploy.yml)）：依次执行`npm run validate`、`npm run typecheck`、`npm run build`。[validate.mjs](../../scripts/validate.mjs)强校验以下项目：
  - 核心分层文档存在性（`AGENTS.md`、`docs/specs/EXTRACTION.md`、`docs/specs/SITE.md`）；
  - 全库`.mdx`/`.md` frontmatter契约（复用[content-schema.mjs](../../src/lib/content-schema.mjs)）；
  - 公司/来源目录双向归属与同公司满3篇预警；
  - `article.insight`引号、禁用正文章节/标记、本地图片存在性与`alt`；
  - SVG `viewBox`与出处水印`jsky.wiki/ai-digest`、孤立资源目录与文件；
  - [scan-archive.md](../scan-archive.md)与内容目录双向登记；
  - `README.md`、`AGENTS.md`、`docs/`（含`docs/specs/`）下Markdown文档与全部文章中的相对链接断链；
  - `astro.config.mjs`中`redirects`源冲突、链式跳转与404目标。
