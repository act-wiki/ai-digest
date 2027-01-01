# 关键知识与决策记录

本项目（ActionGameDesign.ByAI）从零搭建与迭代过程中沉淀的关键知识、架构决策与技术踩坑。供后续开发与 AI 协作参考。

## 1. 项目定位

**ActionGameDesign.ByAI —— 动作游戏设计知识库（AI 驱动）**

- 收集互联网上动作游戏设计分享（GDC、CEDEC、Game AI Pro 演讲与文章）与原创方法论，做成**结构化、可检索、AI 友好**的精选集合。
- 工作流：用户投喂 URL / 关键词 → AI 检索公开信息 → **优先以本地源或一手讲义为准** → 分层提取 → 归档 `.mdx` 与一图流总览 SVG。
- 托管：GitHub Pages 项目站（域名随仓库 owner 变化，不写死）。

## 2. 架构决策

| 决策 | 结论 | 原因 |
|---|---|---|
| 技术栈 | **Astro 5 + Tailwind CSS v4 + @tailwindcss/typography + MDX** | 需要高密度卡片排版与 ViewTransitions，纯自定义站点最灵活 |
| 数据层 | Astro 内容集合 + zod schema（`.mdx` 一条目一文件） | AI 友好：纯文本、可校验、可批量生成 |
| 主页 | 时间轴 / 分类（类别·来源·厂商）双模式导览 + 卡片流 | 支持 `?view=topic\|source\|company` URL 同步与 FLIP 重排 |
| 辅助表格页 | `/index2/`（`src/pages/index2.astro`，带 `noindex`） | 自用总表导出视图，不纳入搜索引擎索引 |
| 文章页 | 封面卡 + 核心观点 + 信息卡 + `.article-point` 正文卡片 + `#summary-recap` + 延伸阅读 + 右侧目录 | 信息密度分层呈现，单文件按区块拆分为独立组件 |
| 正文卡片 | `rehype-article-cards.mjs` 构建期自动包裹 | `###` 小节、无 `###` 的单主题 `##` 节及前置列表/表格均统一呈卡片，无 JS 亦完整呈现 |
| 圆角 | 苹果风格统一：`--r-card: 18px` / `--r-pill: 999px` | 统一美学语言 |

## 3. 内容模型与提取规范（详见 [EXTRACTION.md](EXTRACTION.md) / [../AGENTS.md](../AGENTS.md)）

- **信息密度分层**：`article.insight`（Hook，1 句结论）· 正文（Details）· `article.summary`（文末一句话总结）· `diagram.svg`（一图流回顾）。
- **分类体系**：`article.category`（6 选 1 一级主分类）+ `article.tags`（22 词受控表选 1~2 个，强制校验图标一致）。
- **来源信息**：`source`（`title`·`author`·`authorBio`·`url`·`year`·`type`·`company`）· `references`。
- **生成记录**：`generation` 必填纯字符串（不写日期），如 `本文由 Gemini Neon 首次生成`。

## 4. 设计系统（CSS token 单源管理）

设计 token 集中在 `src/styles/tokens.css`，采用原生 CSS `light-dark()` 单源定义浅色（晨雾暖纸）与深色（暮夜星云）双主题色板，消除重复变量维护：

- 颜色：`--bg` `--ink` `--muted` `--line` `--primary`（主强调靛蓝/月白）`--accent`（朱砂珊瑚/电光珊瑚金）
- 圆角：`--r-card: 18px` / `--r-pill: 999px`
- 字体：`--font-serif`（LXGW WenKai 异步非阻塞加载）`--font-sans`
- 阴影：`--shadow-card` / `--shadow-card-hover`（深色模式仅覆写模糊度、颗粒度与阴影）
- 布局：正文阅读宽 880px（`--content-width`）；主页内容宽 1080px；文章页右侧目录自适应两列/三列并支持窄屏折叠目录。

## 5. 技术经验与踩坑

- **外置 schema 与开发缓存**：修改 `src/lib/content-schema.mjs` 的字段契约时，同步更新 `src/content.config.ts` 注释说明，触发 Astro 5 内容集合缓存失效。
- **Tailwind typography `.prose` 默认 `max-width: 65ch`**：已覆盖为 `max-width: none` 让观点卡片占满 880px。
- **`@counter-style chinese-sec`**：已由 `system: cyclic` 改为 `system: additive`（支持 1～99 节，避免超过 12 节回绕成「一」）。
- **深色 SVG 反相兼容 dev 与 build**：`astro dev` 下图片路径形如 `/_image?href=...&f=svg`，CSS 与 `article-interactions.ts` 均需同时匹配 `.svg` 后缀与 `f=svg` 参数。
- **路径自适应部署**：`build.inlineStylesheets: 'always'` + `src/lib/relative-paths.mjs` 在 `astro:build:done` 把所有站内根路径转为相对路径；`src/lib/base-client.ts` 在 `astro:before-swap` 归一化目标文档相对资源路径，并缓存不蒜子 PV 避免切页后访问量消失。
- **导览轴高亮与容器滚动**：支持原生 `scroll-target-group: auto` 时绝不叠加 JS `.active` 类（避免双高亮），仅在侧栏/移动端横条溢出时由 `scrollspy.ts` 自动微调滚入可视安全区。
- **跨平台 XMind 提取**：`scripts/convert-xmind.mjs` 已改为纯 Node.js 内置 `zlib` 解析 ZIP，不再依赖外部 `unzip` 或 WSL。

## 6. 常用命令与脚本

```bash
npm run dev          # 本地开发（http://localhost:4321/）
npm run build        # 构建到 dist/
npm run validate     # 全库校验（schema、目录双向一致、SVG 水印、正文格式、归档与重定向）
node scripts/convert-xmind.mjs  <file.xmind>  [out.md]   # xmind 节点 → markdown 大纲（跨平台）
node scripts/convert-drawio.mjs <file.drawio> [out.md]   # drawio 节点 → markdown 大纲
```

## 7. 后续待办

- 接入搜索或首页受控标签筛选（可按需选择零依赖标签筛选或 Pagefind 全文索引）。
- 持续深化早期短文（见 `docs/scan-todo.md` 末尾深化项）与待补会员墙/未举办讲题。
