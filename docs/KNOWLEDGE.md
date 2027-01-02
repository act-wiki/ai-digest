# 关键架构决策与踩坑记录

> 文档层级：[AGENTS.md](../AGENTS.md) > `docs/specs/*.md` > `Code`。本文为架构决策（ADR）与技术踩坑参考记录；设计目的与顶层约束见[AGENTS.md](../AGENTS.md)，内容提取规范见[EXTRACTION.md](specs/EXTRACTION.md)，站点架构、视觉Token、页脚与门禁细则见[SITE.md](specs/SITE.md)。

## 1. 关键架构决策

| 决策 | 结论 | 原因 |
|---|---|---|
| 文档治理 | 三层优先级：`AGENTS.md` > `docs/specs/*.md` > `Code` | 顶层设计目的与AI协作入口收拢在`AGENTS.md`，具体规范隔离在`docs/specs/`，与`docs/`下参考文档和实现分层解耦 |
| 技术栈 | Astro 5 + 原生CSS Token（`light-dark()`）+ MDX | 满足高密度卡片排版与ClientRouter；移除冗余Tailwind依赖使内联CSS降幅超70% |
| 数据层 | Astro内容集合 + zod schema（`.mdx`一条目一文件） | 纯文本AI友好，强类型契约同时服务构建与`scripts/validate.mjs` |
| 正文卡片 | `rehype-article-cards.mjs`构建期自动包裹 | 无JS亦可完整呈现`.article-point`卡片，减少作者手写模板负担 |
| 视觉色板 | `src/styles/tokens.css`用原生`light-dark()`单源定义 | 浅色「晨雾暖纸」与深色「暮夜星云」同源维护，消除双套重复变量 |
| 静态部署 | `inlineStylesheets: 'always'` + `relative-paths.mjs` | 产物不写死域名或子路径，可部署到任意目录与GitHub Pages fork |
| 页脚与合规 | 全中文五段式（含非商业研究声明与`AGENTS.md`入口） | 统一语言风格，明确版权与非商业边界，并向读者透明披露AI工作流 |

## 2. 技术经验与踩坑

- 外置schema与开发缓存：修改`src/lib/content-schema.mjs`的字段契约时，须同步更新`src/content.config.ts`注释说明，触发Astro 5内容集合缓存失效。
- 构建期Git元信息单例缓存：`src/lib/site-meta.mjs`在构建期仅执行1次`git`，避免百余静态页重复派生子进程拖慢构建。
- 深色SVG反相兼容dev与build：正文SVG反相规则统一置于全局`src/styles/global.css`（避免Astro scoped选择器隔离失效），同时匹配`.svg`后缀与`f=svg`参数；`@media print`强制回退浅色纸面与无滤镜，保证导出PDF清晰可读。
- 路径自适应与swap前预排：`src/lib/base-client.ts`在`astro:before-swap`提前预排首页分类/筛选DOM、归一化相对资源路径，并通过`MutationObserver`同步与回填不蒜子PV。
- 导览轴与文章目录溢出自动跟随：支持原生`scroll-target-group: auto`时不叠加JS`.active`类（避免双高亮），溢出容器由`scrollspy.ts`自动微调滚入可视安全区。
- 跨平台XMind / Draw.io提取：`scripts/convert-xmind.mjs`与`scripts/convert-drawio.mjs`采用纯Node.js内置`zlib`解析压缩内容，免外部依赖。
- 沙箱内Astro遥测目录限制：在受限环境运行`npm run typecheck`或`npm run build`时，若`mkdir ... AppData\Roaming\astro\Config`触发`EPERM`，附加`ASTRO_TELEMETRY_DISABLED=1`即可正常执行。

## 3. 后续待办

- 按需评估是否引入Pagefind正文级全文索引（首页标题/观点/厂商/讲者/受控标签即时筛选已就绪）。
- 持续深化早期短文（见[scan-todo.md](scan-todo.md)末尾深化项）与待补会员墙/未举办讲题。
