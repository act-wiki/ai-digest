// 全库一致性校验：治理文档存在性、schema、目录双向归属与同公司满3篇预警、SVG 水印与孤立资源文件、正文格式、归档/文档断链与重定向。
// 用法：npm run validate
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { COMPANY_DIRS, GENERIC_COMPANY_NAMES, docsSchema } from '../src/lib/content-schema.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DOCS = join(ROOT, 'src/content/docs');
const ASSETS_DIR = join(ROOT, 'src/assets/articles');
const DOCS_META_DIR = join(ROOT, 'docs');
const ARCHIVE_FILE = join(ROOT, 'docs/scan-archive.md');
const ASTRO_CONFIG_FILE = join(ROOT, 'astro.config.mjs');

const COMPANY_DIR_VALUES = new Set(Object.values(COMPANY_DIRS));
const GENERIC_COMPANIES = new Set(GENERIC_COMPANY_NAMES);
const TYPE_TO_DIR = {
  GDC: 'gdc',
  CEDEC: 'cedec',
  'Game AI Pro': 'gameaipro',
  独立文章: 'other',
};

function* walkDocs(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walkDocs(p);
    else if (p.endsWith('.mdx') || p.endsWith('.md')) yield p;
  }
}

function splitFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  return m ? { fm: m[1], body: m[2] } : null;
}

function validatePlacement(fm, folder, relFromRoot, companyCounts, errors) {
  const company = fm.source.company.trim();
  const sourceType = fm.source.type.trim();
  companyCounts.set(company, (companyCounts.get(company) || 0) + 1);

  const expectedCompanyDir = COMPANY_DIRS[company];
  if (expectedCompanyDir && folder !== expectedCompanyDir) {
    errors.push(`${relFromRoot}: source.company="${company}" 应位于 ${expectedCompanyDir}/ 目录`);
  }
  if (COMPANY_DIR_VALUES.has(folder) && expectedCompanyDir !== folder) {
    errors.push(`${relFromRoot}: 位于专属公司目录 ${folder}/，但 source.company="${company}" 不匹配`);
  }
  if (!COMPANY_DIR_VALUES.has(folder) && folder !== 'ftg' && folder !== 'notes') {
    const expectedTypeDir = TYPE_TO_DIR[sourceType] ?? 'other';
    if (folder !== expectedTypeDir) {
      errors.push(`${relFromRoot}: source.type="${sourceType}" 应位于 ${expectedTypeDir}/ 目录`);
    }
  }
}

function validateBodyAndCollectAssets(fm, body, file, relFromRoot, leaf, referencedAssets, errors) {
  if (/["“”]/.test(fm.article.insight)) {
    errors.push(`${relFromRoot}: article.insight 请使用中文引号「」，不要使用英文或弯双引号`);
  }
  const diagramPath = resolve(ASSETS_DIR, leaf, 'diagram.svg');
  if (!existsSync(diagramPath)) {
    errors.push(`${relFromRoot}: 缺少总览图 src/assets/articles/${leaf}/diagram.svg`);
  } else {
    referencedAssets.add(diagramPath);
  }

  if (/^##\s*(?:总结|小结|结语|回顾)/m.test(body)) {
    errors.push(`${relFromRoot}: 正文不应另立 ## 总结/小结/结语/回顾 章节`);
  }
  if (/✦\s*一句话总结/.test(body)) {
    errors.push(`${relFromRoot}: 正文不应内联「✦ 一句话总结」，请放入 frontmatter article.summary`);
  }
  if (/^>\s*\*\*核心观点/m.test(body)) {
    errors.push(`${relFromRoot}: 正文不应重复书写「> **核心观点」引用块`);
  }
  if (/^\*图[:：]/m.test(body)) {
    errors.push(`${relFromRoot}: 正文不应书写「*图：...*」图注`);
  }

  for (const imgMatch of body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) {
    const [, alt, target] = imgMatch;
    if (!alt.trim()) {
      errors.push(`${relFromRoot}: 图片 "${target}" 缺少 alt 说明文本`);
    }
    if (!/^https?:\/\//.test(target)) {
      const resolved = resolve(dirname(file), target);
      if (!existsSync(resolved)) {
        errors.push(`${relFromRoot}: 图片本地路径不存在 —— ${target}`);
      } else {
        referencedAssets.add(resolved);
      }
    }
  }
}

function validateCompanyThresholds(companyCounts, errors) {
  for (const [company, count] of companyCounts.entries()) {
    if (GENERIC_COMPANIES.has(company)) continue;
    if (count >= 3 && !COMPANY_DIRS[company]) {
      errors.push(`source.company="${company}" 已达 ${count} 篇（≥3），请新建专属公司目录并登记 COMPANY_DIRS`);
    }
  }
}

function validateAssetsDirectory(slugLeafMap, referencedAssets, errors) {
  if (!existsSync(ASSETS_DIR)) return;
  for (const dirName of readdirSync(ASSETS_DIR)) {
    const subDir = join(ASSETS_DIR, dirName);
    if (!statSync(subDir).isDirectory()) continue;
    if (!slugLeafMap.has(dirName)) {
      errors.push(`src/assets/articles/${dirName}: 孤立资源目录（无对应文章 slug）`);
      continue;
    }
    for (const fileName of readdirSync(subDir)) {
      const fullPath = resolve(subDir, fileName);
      if (!statSync(fullPath).isFile()) continue;
      const relAsset = relative(ROOT, fullPath).split('\\').join('/');
      if (!referencedAssets.has(fullPath)) {
        errors.push(`${relAsset}: 孤立配图文件（未被对应文章正文引用）`);
      }
      if (fileName.toLowerCase().endsWith('.svg')) {
        const svg = readFileSync(fullPath, 'utf8');
        if (!/\bviewBox\s*=/i.test(svg)) {
          errors.push(`${relAsset}: SVG 缺少 viewBox 属性`);
        }
        if (!svg.includes('jsky.wiki/ai-digest')) {
          errors.push(`${relAsset}: SVG 缺少出处水印 "jsky.wiki/ai-digest"`);
        }
      }
    }
  }
}

const CORE_GOVERNANCE_DOCS = ['INTENT.md', 'AGENTS.md', 'docs/EXTRACTION.md', 'docs/SITE.md'];

function validateCoreDocs(errors) {
  for (const relDoc of CORE_GOVERNANCE_DOCS) {
    if (!existsSync(join(ROOT, relDoc))) {
      errors.push(`${relDoc}: 缺少核心治理文档（INTENT.md > docs/*.md > AGENTS.md > Code）`);
    }
  }
}

function validateArchiveAndMarkdownLinks(docRelPaths, slugs, docFiles, errors) {
  if (existsSync(ARCHIVE_FILE)) {
    const archive = readFileSync(ARCHIVE_FILE, 'utf8');
    const archived = new Set();
    for (const m of archive.matchAll(/\(\.\.\/src\/content\/docs\/([^)]+)\)/g)) {
      const target = m[1].trim();
      archived.add(target);
      if (!existsSync(join(DOCS, target))) {
        errors.push(`docs/scan-archive.md: 断链 —— ../src/content/docs/${target}`);
      }
    }
    for (const rel of docRelPaths) {
      if (!archived.has(rel)) {
        errors.push(`docs/scan-archive.md: 漏登记文章 —— ${rel}`);
      }
    }
  }

  const metaMdFiles = [
    join(ROOT, 'README.md'),
    join(ROOT, 'INTENT.md'),
    join(ROOT, 'AGENTS.md'),
    ...(existsSync(DOCS_META_DIR)
      ? readdirSync(DOCS_META_DIR)
          .map((n) => join(DOCS_META_DIR, n))
          .filter((p) => statSync(p).isFile() && p.endsWith('.md'))
      : []),
    ...docFiles,
  ].filter(existsSync);

  for (const mf of metaMdFiles) {
    const relMf = relative(ROOT, mf).split('\\').join('/');
    const stripped = readFileSync(mf, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const lm of stripped.matchAll(/!?\[([^\]]*)\]\(([^)]+)\)/g)) {
      const rawTarget = lm[2].trim().split(/\s+/)[0];
      if (!rawTarget || rawTarget.startsWith('#') || /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(rawTarget)) continue;
      const cleanPath = rawTarget.split('#')[0].split('?')[0];
      if (!cleanPath) continue;
      const fsCandidate = cleanPath.startsWith('/') ? join(ROOT, cleanPath) : resolve(dirname(mf), cleanPath);
      if (existsSync(fsCandidate)) continue;
      const routeCandidate = `/${cleanPath.replace(/^\/+|\/+$/g, '')}/`;
      if (cleanPath.startsWith('/') && slugs.has(routeCandidate)) continue;
      errors.push(`${relMf}: 本地相对链接断链 —— ${rawTarget}`);
    }
  }
}

async function validateRedirects(slugs, errors) {
  if (!existsSync(ASTRO_CONFIG_FILE)) return;
  const cfg = (await import('../astro.config.mjs')).default;
  const redirects = cfg.redirects ?? {};
  for (const [from, to] of Object.entries(redirects)) {
    const target = typeof to === 'string' ? to : to?.destination;
    if (!target) {
      errors.push(`astro.config.mjs redirects: 无效目标 ${from}`);
      continue;
    }
    if (slugs.has(from)) {
      errors.push(`astro.config.mjs redirects: 源路径与现有文章冲突 —— ${from}`);
    }
    if (redirects[target]) {
      errors.push(`astro.config.mjs redirects: 存在链式跳转 —— ${from} -> ${target}`);
    }
    if (!slugs.has(target)) {
      errors.push(`astro.config.mjs redirects: 目标路径不存在（404） —— ${from} -> ${target}`);
    }
  }
}

const errors = [];
const slugs = new Set();
const slugLeafMap = new Map();
const docRelPaths = new Set();
const companyCounts = new Map();
const referencedAssets = new Set();
const docFiles = [...walkDocs(DOCS)];
let checked = 0;

for (const file of docFiles) {
  const relFromRoot = relative(ROOT, file).split('\\').join('/');
  const relFromDocs = relative(DOCS, file).split('\\').join('/');
  const slug = relFromDocs.replace(/\.mdx?$/, '');
  const parts = slug.split('/');
  const folder = parts[0];
  const leaf = parts[parts.length - 1];

  docRelPaths.add(relFromDocs);
  slugs.add(`/${slug}/`);

  if (slugLeafMap.has(leaf)) {
    errors.push(`${relFromRoot}: 文件名末段 "${leaf}" 与 ${slugLeafMap.get(leaf)} 重复，会导致 diagram.svg 冲突`);
  } else {
    slugLeafMap.set(leaf, relFromDocs);
  }

  const parsedParts = splitFrontmatter(readFileSync(file, 'utf8'));
  if (!parsedParts) {
    errors.push(`${relFromRoot}: 缺少 frontmatter`);
    continue;
  }

  let data;
  try {
    data = yaml.load(parsedParts.fm) ?? {};
  } catch (e) {
    errors.push(`${relFromRoot}: YAML 解析失败 —— ${e.message}`);
    continue;
  }

  const result = docsSchema.safeParse(data);
  checked++;
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${relFromRoot}: ${issue.path.join('.') || '(root)'} —— ${issue.message}`);
    }
    continue;
  }

  validatePlacement(result.data, folder, relFromRoot, companyCounts, errors);
  validateBodyAndCollectAssets(result.data, parsedParts.body, file, relFromRoot, leaf, referencedAssets, errors);
}

validateCoreDocs(errors);
validateCompanyThresholds(companyCounts, errors);
validateAssetsDirectory(slugLeafMap, referencedAssets, errors);
validateArchiveAndMarkdownLinks(docRelPaths, slugs, docFiles, errors);
await validateRedirects(slugs, errors);

if (errors.length > 0) {
  for (const err of errors) console.error(`✗ ${err}`);
  console.error(`\n校验失败：已检查 ${checked} 篇文章，发现 ${errors.length} 个问题。`);
  process.exit(1);
}

console.log(`\n校验完成：${checked} 个文件，全部通过。`);
