import type { CollectionEntry } from 'astro:content';

export interface RelatedArticleItem {
  slug: string;
  href: string;
  title: string;
  insight: string;
  source: CollectionEntry<'docs'>['data']['source'];
  reason: string;
}

const GENERIC_COMPANIES = new Set(['', '其他', '设计者笔记', '旗舰评论']);

/**
 * 构建期静态计算相关延伸阅读：
 * 重叠受控短标签（+6）> 同主分类（+4）> 同厂商（+2），同分按年份倒序。
 */
export function getRelatedArticles(
  current: CollectionEntry<'docs'>,
  allEntries: CollectionEntry<'docs'>[],
  limit = 4
): RelatedArticleItem[] {
  const curCat = current.data.article.category;
  const curTags = new Set((current.data.article.tags ?? []).map((t) => t.label));
  const curCompany = (current.data.source?.company ?? '').trim();

  return allEntries
    .filter((e) => e.slug !== current.slug)
    .map((e) => {
      const eTags = (e.data.article.tags ?? []).map((t) => t.label);
      const sharedTags = eTags.filter((label) => curTags.has(label));
      const sameCat = e.data.article.category === curCat;
      const eCompany = (e.data.source?.company ?? '').trim();
      const sameCompany = Boolean(curCompany && !GENERIC_COMPANIES.has(curCompany) && eCompany === curCompany);

      const score = sharedTags.length * 6 + (sameCat ? 4 : 0) + (sameCompany ? 2 : 0);

      let reason: string;
      if (sharedTags.length > 0) {
        reason = `同标签 · ${sharedTags[0]}`;
      } else if (sameCat && sameCompany) {
        reason = `${e.data.article.category} · ${eCompany}`;
      } else if (sameCat) {
        reason = `同分类 · ${e.data.article.category}`;
      } else if (sameCompany) {
        reason = `同厂商 · ${eCompany}`;
      } else {
        reason = e.data.article.category;
      }

      const yearVal = typeof e.data.source?.year === 'number' ? e.data.source.year : -Infinity;
      return {
        entry: e,
        score,
        yearVal,
        reason,
      };
    })
    .sort((a, b) => b.score - a.score || b.yearVal - a.yearVal || a.entry.slug.localeCompare(b.entry.slug))
    .slice(0, limit)
    .map(({ entry, reason }) => ({
      slug: entry.slug,
      href: `/${entry.slug}/`,
      title: entry.data.article.title,
      insight: entry.data.article.insight ?? '',
      source: entry.data.source,
      reason,
    }));
}
