import { execSync } from 'node:child_process';

function computeLastUpdated() {
  try {
    const iso = execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim();
    const [y, m, d] = iso.split('-').map(Number);
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return `${months[m - 1]} ${d}, ${y}`;
  } catch {
    return '';
  }
}

function computeRepoUrl() {
  const envRepo = process.env.GITHUB_REPOSITORY?.trim();
  if (envRepo && envRepo.includes('/')) return `https://github.com/${envRepo}`;
  try {
    const raw = execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
    const m = raw.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/i);
    if (m) return `https://github.com/${m[1]}`;
  } catch {
    // ignore
  }
  return 'https://github.com/act-wiki/ai-digest';
}

// 构建期模块级单例缓存，避免百余静态页渲染时重复派生 git 子进程。
export const LAST_UPDATED = computeLastUpdated();
export const REPO_URL = computeRepoUrl();
