import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

function* walkHtml(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walkHtml(full);
    else if (name.endsWith('.html')) yield full;
  }
}

function rewriteSrcset(value, toRel) {
  return value
    .split(',')
    .map((part) => part.replace(/^(\s*)(\/(?!\/)\S+)/, (_, ws, url) => `${ws}${toRel(url)}`))
    .join(',');
}

function rewriteHtml(html, prefix) {
  const toRel = (rootPath) => `${prefix}${rootPath.slice(1)}`;

  // 仅改写 HTML 标签属性里的站内根路径，避免误伤正文文本与外链（含协议相对 URL //）。
  let out = html.replace(/<(?:a|link|script|img|source)\b[^>]*>/gi, (tag) => {
    let next = tag.replace(/(\s(?:href|src)=")(\/(?!\/)[^"]*)(")/gi, (_, pre, url, post) => `${pre}${toRel(url)}${post}`);
    next = next.replace(/(\ssrcset=")([^"]*)(")/gi, (_, pre, val, post) => `${pre}${rewriteSrcset(val, toRel)}${post}`);
    return next;
  });

  // 改写静态重定向页中的 <meta http-equiv="refresh" content="0;url=/...">。
  out = out.replace(/<meta\b[^>]*http-equiv="refresh"[^>]*>/gi, (tag) =>
    tag.replace(/(content="[^"]*?\burl=)(\/(?!\/)[^";]*)/gi, (_, pre, url) => `${pre}${toRel(url)}`)
  );

  return out;
}

/**
 * 构建后把 build 中所有 HTML 的站内根路径转为相对路径，
 * 使同一份静态产物可直接部署在任意域名与任意子路径（/、/ai-digest/、多层路径等）。
 */
export default function relativePaths() {
  return {
    name: 'relative-paths',
    hooks: {
      'astro:build:done'({ dir }) {
        const distDir = fileURLToPath(dir);
        for (const file of walkHtml(distDir)) {
          const relDir = relative(distDir, dirname(file)).replace(/\\/g, '/');
          const depth = relDir ? relDir.split('/').length : 0;
          const prefix = depth === 0 ? './' : '../'.repeat(depth);
          const original = readFileSync(file, 'utf8');
          const rewritten = rewriteHtml(original, prefix);
          if (rewritten !== original) {
            writeFileSync(file, rewritten, 'utf8');
          }
        }
      },
    },
  };
}
