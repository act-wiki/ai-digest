import { z } from 'zod';

// 受控一级知识域（单选，互斥，全站唯一事实来源）
export const ARTICLE_CATEGORIES = [
  { name: '战斗系统', icon: '⚔️', desc: '核心战斗循环、武器机制、近远程攻防、节奏与难度平衡' },
  { name: '敌人与伙伴 AI', icon: '🤖', desc: '决策架构、群战小队调度、AI 导演、伙伴协同、空间查询与玩家感知' },
  { name: '动画与手感', icon: '💥', desc: '打击感与顿帧、身体力学、角色/敌人动画、Motion Matching 与分层解耦' },
  { name: '镜头与视觉传达', icon: '🎥', desc: '2D/3D 相机系统、战斗 VFX 可读性、美术辨识度与声音反馈' },
  { name: '关卡与世界引导', icon: '🗺️', desc: '关卡结构、开放世界地标与无 UI 引导、程序化地形与高潮编排' },
  { name: '方法论与研发工程', icon: '🧭', desc: '通用设计框架、快速原型迭代、开发复盘、跨职能协作与性能优化' },
];

export const ARTICLE_CATEGORY_NAMES = ARTICLE_CATEGORIES.map((c) => c.name);
export const ARTICLE_CATEGORY_MAP = Object.fromEntries(ARTICLE_CATEGORIES.map((c) => [c.name, c]));

// 受控二级专题标签（每篇 1~2 个，用于跨知识域聚合深读）
export const CONTROLLED_TAGS = [
  { label: '近战与武器', icon: '🗡️' },
  { label: '远程与射击', icon: '🎯' },
  { label: '战斗循环', icon: '🔄' },
  { label: '难度与平衡', icon: '⚖️' },
  { label: '决策架构', icon: '🧠' },
  { label: '群战与小队', icon: '👥' },
  { label: 'AI 导演', icon: '🎬' },
  { label: '伙伴 AI', icon: '🤝' },
  { label: '玩家感知与反应', icon: '👁️' },
  { label: '空间查询与寻路', icon: '📍' },
  { label: '打击感与反馈', icon: '💥' },
  { label: '角色与敌人动画', icon: '🏃' },
  { label: '动画架构', icon: '🧩' },
  { label: '相机系统', icon: '🎥' },
  { label: '特效与可读性', icon: '✨' },
  { label: '声音与音乐', icon: '🔊' },
  { label: '关卡结构', icon: '🧱' },
  { label: '开放世界引导', icon: '🧭' },
  { label: '程序化生成', icon: '⚙️' },
  { label: '无障碍与辅助', icon: '🛡️' },
  { label: '格斗游戏', icon: '🥊' },
  { label: '设计方法论', icon: '📐' },
  { label: '原型与迭代', icon: '🧪' },
  { label: '开发复盘', icon: '📋' },
];

export const CONTROLLED_TAG_NAMES = CONTROLLED_TAGS.map((t) => t.label);

// Astro 构建与独立校验共用的内容契约。
export const docsSchema = z.object({
  status: z.enum(['done', 'wip']),
  generation: z.string().trim().min(1).optional(),
  article: z.object({
    title: z.string().trim().min(1),
    category: z.enum(/** @type {[string, ...string[]]} */ (ARTICLE_CATEGORY_NAMES)),
    insight: z.string().optional(),
    summary: z.string().trim().min(1).optional(),
    tags: z
      .array(
        z.object({
          label: z.enum(/** @type {[string, ...string[]]} */ (CONTROLLED_TAG_NAMES)),
          icon: z.string().optional(),
        })
      )
      .min(1, 'article.tags 至少保留 1 个受控专题标签')
      .max(2, 'article.tags 最多保留 2 个受控专题标签（另含 1 个主知识域 article.category）')
      .default([]),
  }),
  source: z
    .object({
      title: z.string().optional(),
      author: z.string().optional(),
      authorBio: z.string().optional(),
      url: z.string().optional(),
      year: z.union([z.number(), z.string()]).optional(),
      type: z.string().optional(),
      company: z.string().optional(),
    })
    .optional(),
  references: z
    .array(
      z.object({
        label: z.string(),
        url: z.string(),
        type: z.enum(['original', 'translation', 'other']).default('other'),
      })
    )
    .default([]),
  description: z.string().optional(),
});
