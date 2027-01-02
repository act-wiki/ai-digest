# AGENTS.md

本仓库是ActionGameDesign.ByAI（动作游戏设计知识库），以AI工作流整理GDC、CEDEC、Game AI Pro等公开分享与原创方法论。本文件是顶层约束与AI协作入口（也是站内页脚「AI工作流」链接的目标页面）。

## 设计目的（顶层约束）

> 本节由项目维护者主写，AI默认只读；仅保留核心目标、Trade-offs与Non-Goals、合规边界与核心架构不变量。如需调整，须先向用户确认，不要擅自改写。

### 长期目标与定位

ActionGameDesign.ByAI（动作游戏设计知识库）以AI工作流整理动作游戏设计相关的公开演讲、文章与原创方法论，沉淀结构化、高信息密度、纯文本且人机均易读的知识集合。

- 定位是可溯源的速览与研习索引：每篇文章必须附原始出处与参考链接，供读者自行核实。
- 事实边界明确：区分开发者原话、现场报道转述与整理推论，绝不以AI推论冒充原话或实机证据。

### 收录边界、Trade-offs与Non-Goals

- 收录边界：仅收录与动作游戏设计直接相关的内容，包括战斗机制、角色操作与手感、攻击与交互动画、战斗与伙伴AI、战斗镜头、关卡引导、直接影响战斗判断的特效与可读性，以及动作设计理论。
- 明确排除：通用持续集成（CI）、质量保障（QA）、制作管理、纯引擎底层技术、与动作玩法无关的背景美术等过泛主题。
- 非目标：不追求会议讲题全集；不发布资料不足的施工占位文（`wip`）；不引入后端服务或闭源专有格式。

### 非商业与合规边界

本站为独立动作游戏设计知识整理与研究项目，非商业运营，与所涉游戏开发商、发行商及会议主办方无任何官方关联或背书。站内引用的商业游戏名称、商标、公开演讲与文章观点及少量讲义配图均归各自权利人所有，仅在评论、学习与教学研究最小必要范围内使用；权利人如有异议，经联系核实后第一时间移除对应内容。

### 核心架构不变量

- 单一数据源：一条目一个纯文本`.mdx`文件，结构与约束由单一schema真源驱动构建与校验。
- 信息密度分层：每篇由一句话核心结论（Hook）、结构化细节卡片（Details）、文末一句话总结与一图流总览图（`diagram.svg`）构成。
- 零后端静态部署：构建产物为纯静态站点，站内资源路径自适应部署子路径。
- 阅读体验底线：支持浅/深双主题与打印导出PDF清晰可读。

## 文档分层与优先级

严格遵循三层优先级，冲突时上位优先：

`AGENTS.md` > `docs/specs/*.md` > `Code`

- `AGENTS.md`：顶部「设计目的（顶层约束）」由维护者主写、AI默认只读；其余章节定义AI协作入口、模型分工、工作流与防错红线。
- `docs/specs/*.md`：模块规范，记录具体内容提取、技术与界面约束，与`docs/`下其他参考文档隔离；改动实现前须先更新对应规范，阶段收尾时将临时纠偏下沉至此，保持顶层精简。
- `Code`：`src/`、`scripts/`、`astro.config.mjs`等实现与校验脚本。

## 文档地图（按任务查表）

| 任务 | 文档 | 层级 |
|---|---|---|
| 了解核心目标、收录边界、合规红线 | 本文件「设计目的（顶层约束）」 | 顶层约束 |
| 收录、撰写、复修文章与配图 | [docs/specs/EXTRACTION.md](docs/specs/EXTRACTION.md) | 模块规范 |
| 修改页面、视觉Token、页脚、路由、构建或校验 | [docs/specs/SITE.md](docs/specs/SITE.md) | 模块规范 |
| 复制整理提示词模板 | [docs/PROMPTS.md](docs/PROMPTS.md) | 参考模板 |
| 查阅架构决策（ADR）与技术踩坑 | [docs/KNOWLEDGE.md](docs/KNOWLEDGE.md) | 参考记录 |
| 查重与查看已收录索引 | [docs/scan-archive.md](docs/scan-archive.md) | 运维索引 |
| 查看待补材料与后续深化队列 | [docs/scan-todo.md](docs/scan-todo.md) | 运维索引 |

## 模型分工约定

按角色分工，不写死具体模型名（避免旧ID下线、改名或重定向后规则失效）：

| 阶段 | 模型档位 | 说明 |
|---|---|---|
| 检索 / 扫描（找演讲、找链接、翻资料） | 快而省 | 量大但不需要深度推理 |
| 正文写作（精修中文、去AI味、信息密度分层） | 强而准 | 追求文字质量与细节准确 |

主对话负责判断、规划与汇总；派发子代理或工作流时，按上述档位显式指定当下可用的模型ID，不沿用已下线的旧ID。

## AI 工作流

### 内容编纂流

1. 查重核题：对照[docs/scan-archive.md](docs/scan-archive.md)与[docs/scan-todo.md](docs/scan-todo.md)确认尚未收录且符合本文件顶部收录边界。
2. 采集一手材料：优先本地`sources/`缓存（已加入`.gitignore`，不入库上传）、完整讲义、作者文章与录像字幕；图表必须读原图。
3. 分层提取与产出：按[docs/specs/EXTRACTION.md](docs/specs/EXTRACTION.md)生成纯文本`.mdx`（字段契约见`src/lib/content-schema.mjs`）与`src/assets/articles/<slugLeaf>/diagram.svg`。
4. 登记归档：将文章登记进[docs/scan-archive.md](docs/scan-archive.md)，并从[docs/scan-todo.md](docs/scan-todo.md)移除对应待办项。
5. 门禁校验：运行`npm run validate`与`npm run build`，全部通过后再提交。

### 站点改动流

1. 先查并更新[docs/specs/SITE.md](docs/specs/SITE.md)中对应的路由、视觉Token、页脚或门禁约定。
2. 再修改`src/`、`scripts/`或`astro.config.mjs`。
3. 依次运行`npm run validate`、`npm run typecheck`与`npm run build`，确认全部通过。

## 换模型防错红线

以下规则源自历史失误，任何新模型动笔前须逐条遵守：

1. 格式硬约束：正文用`## 分节 + ### 小节 + - **加粗**：细节`组织，禁止段落式散文或纯表格替代要点结构；不在正文另立`## 总结/小结/结语/回顾`，不内联`> **核心观点**`、`> ✦ 一句话总结`或`*图：...*`图注。动笔前先读≥3篇标杆文章对齐结构。
2. 不得自创约定：新增正文标记、结尾样式、frontmatter字段或分类目录前，必须先获批并更新对应`docs/specs/*.md`规范，再全局一致落地，禁止局部试水。
3. 信息密度不降级：保留失败原型、触发条件、实现步骤、代价与反例，宁可详实不可略写；样板学习≠事实来源，所有数字与结论仍须返回原材料核对。
4. 严守收录边界与只发完成稿：仅收动作设计直接相关主题；仅发布`status: done`完成稿，资料不足留在[docs/scan-todo.md](docs/scan-todo.md)，不建占位文。
5. 真实模型署名：`generation`不写日期，填实际具体模型名（`本文由 <模型> 首次生成`，实质改动追加`，由 <模型> 后续修改`，多模型用顿号连接）。
6. 目录归属与迁移配redirect：目录规则见[docs/specs/EXTRACTION.md](docs/specs/EXTRACTION.md)与`src/lib/content-schema.mjs`的`COMPANY_DIRS`；迁移必须同步更新[docs/scan-archive.md](docs/scan-archive.md)与`astro.config.mjs`的`redirects`一步直达最终地址，不改`generation`。
7. 结尾唯一：全库仅保留`#summary-recap`（一句话总结 + 一图流总览图）与`generation`这一种统一结尾。

## 校验与提交纪律

- 常用命令：`npm run validate`（全库与治理文档校验）、`npm run typecheck`（类型检查）、`npm run build`（静态构建至`build/`）、`npm run dev`（本地预览）。
- 在受限沙箱环境运行`typecheck`或`build`遇Astro遥测目录`EPERM`时，附加`ASTRO_TELEMETRY_DISABLED=1`。
- 修改完成并通过相关校验后，默认创建本地`git commit`，无需再次确认；推送远端或发布按用户指示执行。
