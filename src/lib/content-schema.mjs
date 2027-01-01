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
export const CONTROLLED_TAG_MAP = Object.fromEntries(CONTROLLED_TAGS.map((t) => [t.label, t.icon]));

// 受控来源类型与非独立厂商泛分类
export const SOURCE_TYPES = ['GDC', 'CEDEC', 'Game AI Pro', '独立文章'];
export const GENERIC_COMPANY_NAMES = ['其他', '设计者笔记', '旗舰评论'];

// 专属公司目录映射（双向一致性校验与构建共用）
export const COMPANY_DIRS = {
  Capcom: 'capcom',
  Cygames: 'cygames',
  FromSoftware: 'fromsoftware',
  'Insomniac Games': 'insomniac-games',
  'Naughty Dog': 'naughty-dog',
  Nintendo: 'nintendo',
  PlatinumGames: 'platinumgames',
  'Santa Monica Studio': 'santa-monica',
  'Square Enix': 'square-enix',
  'Sucker Punch Productions': 'sucker-punch',
  Ubisoft: 'ubisoft',
};

// Astro 构建与独立校验共用的内容契约。
export const docsSchema = z.object({
  status: z.literal('done'),
  generation: z
    .string()
    .trim()
    .min(1, 'generation 为必填字符串（不写日期）')
    .refine((val) => !/\d{4}[-年/.]\d{1,2}/.test(val), 'generation 不应包含日期')
    .refine(
      (val) => /^本文由 .+ 首次生成(?:，由 .+ 后续修改)?$/.test(val),
      'generation 须符合「本文由 <模型> 首次生成（，由 <模型> 后续修改）」句式'
    ),
  article: z.object({
    title: z.string().trim().min(1),
    category: z.enum(/** @type {[string, ...string[]]} */ (ARTICLE_CATEGORY_NAMES)),
    insight: z.string().trim().min(1, 'article.insight 必填'),
    summary: z.string().trim().min(1, 'article.summary 必填'),
    tags: z
      .array(
        z
          .object({
            label: z.enum(/** @type {[string, ...string[]]} */ (CONTROLLED_TAG_NAMES)),
            icon: z.string().trim().min(1, 'article.tags[].icon 必填'),
          })
          .superRefine((tag, ctx) => {
            const expected = CONTROLLED_TAG_MAP[tag.label];
            if (tag.icon !== expected) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['icon'],
                message: `标签「${tag.label}」图标应为「${expected}」，实际为「${tag.icon}」`,
              });
            }
          })
      )
      .min(1, 'article.tags 至少保留 1 个受控短标签')
      .max(2, 'article.tags 最多保留 2 个受控短标签'),
  }),
  source: z.object({
    title: z.string().trim().min(1).optional(),
    author: z.string().trim().min(1).optional(),
    authorBio: z.string().trim().min(1).optional(),
    url: z.string().trim().url('source.url 须为有效 URL').optional(),
    year: z.number({ invalid_type_error: 'source.year 须为整数年份' }).int().min(1970).max(2035),
    type: z.enum(/** @type {[string, ...string[]]} */ (SOURCE_TYPES)),
    company: z.string().trim().min(1, 'source.company 必填'),
  }),
  references: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        url: z.string().trim().url('references[].url 须为有效 URL'),
        type: z.enum(['original', 'translation', 'other']).default('other'),
      })
    )
    .default([]),
  description: z.string().optional(),
});
