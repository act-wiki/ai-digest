import { z } from 'zod';

// 受控一级主分类（单选、互斥、全站统一 4 字短名）
export const ARTICLE_CATEGORIES = [
  { name: '战斗系统', icon: '⚔️' },
  { name: '游戏 AI', icon: '🤖' },
  { name: '动画手感', icon: '💥' },
  { name: '美学表现', icon: '🎨' },
  { name: '关卡设计', icon: '🗺️' },
  { name: '设计理论', icon: '🧭' },
];

export const ARTICLE_CATEGORY_NAMES = ARTICLE_CATEGORIES.map((c) => c.name);
export const ARTICLE_CATEGORY_MAP = Object.fromEntries(ARTICLE_CATEGORIES.map((c) => [c.name, c]));

// 受控二级短标签（1~2 个，带图标，稳守单行）
export const CONTROLLED_TAGS = [
  { label: '近战', icon: '🗡️' },
  { label: '远程射击', icon: '🎯' },
  { label: '难度平衡', icon: '⚖️' },
  { label: '格斗', icon: '🥊' },
  { label: '决策架构', icon: '🧠' },
  { label: '群战', icon: '👥' },
  { label: 'AI 导演', icon: '🎬' },
  { label: '伙伴 AI', icon: '🤝' },
  { label: '玩家感知', icon: '👁️' },
  { label: '空间查询', icon: '📍' },
  { label: '打击感', icon: '💥' },
  { label: '动画架构', icon: '🧩' },
  { label: '相机', icon: '🎥' },
  { label: '音效', icon: '🔊' },
  { label: '可读性', icon: '✨' },
  { label: '演出叙事', icon: '🎭' },
  { label: '视线引导', icon: '🏮' },
  { label: '开放世界', icon: '🧭' },
  { label: '程序化', icon: '⚙️' },
  { label: '原型', icon: '🧪' },
  { label: '核心框架', icon: '📐' },
  { label: '创作理念', icon: '💡' },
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
      .min(1, 'article.tags 至少保留 1 个受控短标签')
      .max(2, 'article.tags 最多保留 2 个受控短标签')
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
