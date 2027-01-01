import { defineCollection } from 'astro:content';
import { docsSchema } from './lib/content-schema.mjs';

export const collections = {
  // 内容契约已收紧为 status: done、generation 标准无日期句式、source.year 整数、source.type 受控枚举及 tag 图标一致校验；
  // 变更外置 schema 时同步更新此注释说明，触发 Astro 5 内容集合缓存刷新。
  docs: defineCollection({
    type: 'content',
    schema: docsSchema,
  }),
};
