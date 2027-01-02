# PROMPTS.md

> 本模板派生自[EXTRACTION.md](specs/EXTRACTION.md)与[AGENTS.md](../AGENTS.md)；字段契约以`src/lib/content-schema.mjs`为准。

给任意 LLM 用的「整理动作游戏分享」提示词模板。把下面这段（连同要整理的材料）发给 AI，即可产出符合本仓库 `src/lib/content-schema.mjs` 最新契约的条目草稿。

---

## 任务

把下面这条动作游戏分享整理成本仓库的一条 `.mdx` 条目。按「信息密度分层」提取：一句 Hook（`article.insight`）+ 正文要点卡片 + 一句话总结（`article.summary`），正文用中文。

### 材料

- 标题 / 游戏名：
- 厂商 / 作者：
- 年份：
- 分享人 / 职位：
- 来源（`GDC` / `CEDEC` / `Game AI Pro` / `独立文章`）：
- 原标题（演讲标题 / 文章标题）：
- 源链接：
- 参考翻译 / 延伸阅读链接（如有）：
- 备注（可选）：

### 输出格式（严格复制此结构）

```markdown
---
status: done
article:
  title: <中文标题>
  category: <6 选 1：战斗系统 | 游戏 AI | 动画手感 | 美学表现 | 关卡设计 | 设计理论>
  insight: <一句话结论/Hook，用中文引号「」，禁用英文直双引号或弯双引号>
  summary: <文末一句话总结，将与总览图一同渲染在 #summary-recap 区块>
  tags:
    - label: <从下方 22 词受控表选取 1~2 个>
      icon: <必须与受控表图标完全一致>
source:
  title: "<原标题>"
  author: <分享人/作者>
  authorBio: <作者简介与职位，简明客观>
  url: <源链接>
  year: <年份数字>
  type: <GDC | CEDEC | Game AI Pro | 独立文章>
  company: <厂商/来源方，如 Capcom；泛分类可填 其他>
references:
  - label: <参考名>
    url: <链接>
    type: <original | translation | other>
description: <可选：简明摘要，留空时页面自动回退使用 insight/summary>
generation: 本文由 <实际具体模型名> 首次生成
---

## <分节标题>

### <小节标题>

- **<核心要点>**：<具体解释、例子、条件或代价>
```

### 受控二级短标签（每篇选 1~2 个，图标必须严格对应）

| label | icon | label | icon | label | icon |
| --- | --- | --- | --- | --- | --- |
| `近战` | `🗡️` | `伙伴 AI` | `🤝` | `可读性` | `✨` |
| `远程射击` | `🎯` | `玩家感知` | `👁️` | `演出叙事` | `🎭` |
| `难度平衡` | `⚖️` | `空间查询` | `📍` | `视线引导` | `🏮` |
| `格斗` | `🥊` | `打击感` | `💥` | `开放世界` | `🧭` |
| `决策架构` | `🧠` | `动画架构` | `🧩` | `程序化` | `⚙️` |
| `群战` | `👥` | `相机` | `🎥` | `原型` | `🧪` |
| `AI 导演` | `🎬` | `音效` | `🔊` | `核心框架` | `📐` |
| | | | | `创作理念` | `💡` |

### 要求

1. **信息密度分层**（详见 [`docs/specs/EXTRACTION.md`](specs/EXTRACTION.md)）：
   - `article.insight` 只提炼**一句**，能独立成立；用中文引号「」。
   - 正文用 `## 分节 + ### 小节 + - **加粗**：细节` 组织；保留失败原型、触发条件、实现步骤、代价与反例，宁可详实不可略写。
   - **禁止**在正文顶部重复写 `> **核心观点**：...`，**禁止**在正文另立 `## 总结` / `## 小结` / `## 结语` / `## 回顾`，**禁止**在正文内联 `> ✦ 一句话总结`，**禁止**写 `*图：本文示意...*` 图注。
2. **一图流总览 SVG**：配套放到 `src/assets/articles/<slugLeaf>/diagram.svg`，须包含 `viewBox` 与右下角水印 `jsky.wiki/ai-digest`；确保 `<slugLeaf>` 全库唯一。
3. **只发完成稿**：只有资料充分且正文完成才标 `status: done`（schema 已拒绝 `wip`）；资料不足的主题写入 `docs/scan-todo.md`，不生成占位文章。
4. **`generation` 规范**：纯字符串且不写日期，填实际具体模型名：`本文由 <模型> 首次生成`；有实质内容改动再追加 `，由 <模型> 后续修改`（多模型用顿号连接）。
5. **归档与目录**：按 `AGENTS.md` 与 `COMPANY_DIRS`（`src/lib/content-schema.mjs`）放入对应目录，同步登记 `docs/scan-archive.md`，并跑 `npm run validate` 与 `npm run build` 校验。
6. 先核读完整可得材料，图表需查看原图；每个主要观点用具体案例支撑，区分作者事实与本文推论，注明材料边界。
