import { defineCollection } from 'astro:content';
import { docsSchema } from './lib/content-schema.mjs';

export const collections = {
  // 内容契约已收紧为 status: done、必填 generation/insight/summary 及受控 tag 图标一致校验；
  // 变更外置 schema 时同步更新此注释说明，触发 Astro 5 内容集合缓存刷新。
  docs: defineCollection({
    type: 'content',
    schema: docsSchema,
  }),
};
