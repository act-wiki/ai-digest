// 站点外壳客户端逻辑：ViewTransitions 主角卡片配对、相对路径归一化、主题切换、返回顶部与不蒜子 PV 缓存回填。

let initialized = false;
let cachedSitePv = '';
let pvPollTimer = 0;

function initHeroAndSwap(): void {
  // 仅给当前点击/返回的那 1 张主角卡片动态赋予 view-transition-name，
  // 保留「卡片 ↔ 文章封面」主角形变动画，避免首页百张卡片同时生成快照层引发闪烁。
  document.addEventListener('astro:before-preparation', (e) => {
    document.querySelectorAll<HTMLElement>('a.art[data-slug]').forEach((el) => {
      el.style.viewTransitionName = '';
    });
    let card = e.sourceElement instanceof Element ? e.sourceElement.closest<HTMLElement>('a.art[data-slug]') : null;
    if (!card && e.to) {
      const targetPath = e.to.pathname.replace(/\/+$/, '');
      card =
        Array.from(document.querySelectorAll<HTMLAnchorElement>('a.art[data-slug]')).find(
          (a) => new URL(a.href).pathname.replace(/\/+$/, '') === targetPath
        ) ?? null;
    }
    if (card) card.style.viewTransitionName = 'article-hero';
  });

  // ViewTransitions 在 pushState 前就会把新文档写入 DOM：
  // 1) 同步当前主题，避免切页瞬间闪烁；
  // 2) 从文章页返回首页时为对应 slug 卡片挂上 article-hero 触发反向主角过渡；
  // 3) 将相对资源路径按目标地址 e.to 归一化，避免跨目录层级切换时图片或脚本相对路径错位。
  document.addEventListener('astro:before-swap', (e) => {
    const to = e.to;
    const doc = e.newDocument;
    if (!doc) return;
    const curTheme = document.documentElement.dataset.theme;
    if (curTheme) doc.documentElement.dataset.theme = curTheme;
    const fromSlug = document.querySelector('[data-article-slug]')?.getAttribute('data-article-slug');
    if (fromSlug) {
      const backCard = Array.from(doc.querySelectorAll<HTMLElement>('a.art[data-slug]')).find(
        (el) => el.getAttribute('data-slug') === fromSlug
      );
      if (backCard) backCard.style.viewTransitionName = 'article-hero';
    }
    if (!to) return;
    const isRelative = (val: string | null) =>
      Boolean(val) && !val!.startsWith('#') && !val!.startsWith('//') && !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(val!);
    const toSitePath = (val: string) => {
      const resolved = new URL(val, to);
      return resolved.pathname + resolved.search + resolved.hash;
    };
    doc.querySelectorAll('img[src], source[src], script[src], link[href]:not([rel="canonical"])').forEach((el) => {
      for (const attr of ['src', 'href']) {
        const raw = el.getAttribute(attr);
        if (isRelative(raw)) el.setAttribute(attr, toSitePath(raw!));
      }
    });
    doc.querySelectorAll('img[srcset], source[srcset]').forEach((el) => {
      const srcset = el.getAttribute('srcset');
      if (!srcset) return;
      el.setAttribute(
        'srcset',
        srcset
          .split(',')
          .map((part) => {
            const m = part.trim().match(/^(\S+)([\s\S]*)$/);
            if (!m || !isRelative(m[1])) return part;
            return `${toSitePath(m[1])}${m[2]}`;
          })
          .join(', ')
      );
    });
  });
}

function setRepoLinks(): void {
  const host = window.location.hostname;
  if (!host.endsWith('.github.io')) return;
  const owner = host.slice(0, -'.github.io'.length);
  const repo = window.location.pathname.split('/')[1];
  if (!owner || !repo) return;
  const base = `https://github.com/${owner}/${repo}`;
  document.querySelectorAll<HTMLAnchorElement>('[data-repo-suffix]').forEach((a) => {
    a.href = base + (a.getAttribute('data-repo-suffix') || '');
  });
}

function initThemeToggle(): void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const getCurrent = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const applyTheme = (theme: 'light' | 'dark') => {
    document.documentElement.dataset.theme = theme;
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
      btn.setAttribute('aria-label', theme === 'dark' ? '切换到浅色主题（晨雾暖纸）' : '切换到深色主题（暮夜星云）');
    }
  };

  const syncButton = () => applyTheme(getCurrent());
  syncButton();
  document.addEventListener('astro:page-load', syncButton);

  let switchTimer = 0;
  document.addEventListener('click', (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('#theme-toggle') : null;
    if (!btn) return;
    const next = getCurrent() === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.add('theme-switching');
    window.clearTimeout(switchTimer);
    switchTimer = window.setTimeout(() => document.documentElement.classList.remove('theme-switching'), 380);
    applyTheme(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // 隐私模式下忽略
    }
  });

  mq.addEventListener('change', (ev) => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') return;
    } catch {
      // ignore
    }
    applyTheme(ev.matches ? 'dark' : 'light');
  });
}

function initBackToTop(): void {
  let rafId = 0;
  const sync = () => {
    rafId = 0;
    const btn = document.getElementById('back-to-top');
    if (!btn) return;
    const show = window.scrollY > 560;
    btn.classList.toggle('visible', show);
    btn.setAttribute('aria-hidden', String(!show));
    btn.tabIndex = show ? 0 : -1;
  };
  const schedule = () => {
    if (!rafId) rafId = window.requestAnimationFrame(sync);
  };
  sync();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('astro:page-load', sync);
  document.addEventListener('click', (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest('#back-to-top') : null;
    if (!btn) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  });
}

// 缓存不蒜子异步填充的站点 PV；ViewTransitions 切页重建页脚后立即回填，避免计数永久隐藏。
function syncVisitCount(): void {
  const wrap = document.getElementById('visit-count');
  const val = document.getElementById('busuanzi_value_site_pv');
  if (!wrap || !val) return;

  const existing = val.textContent?.trim();
  if (existing) {
    cachedSitePv = existing;
    wrap.hidden = false;
    return;
  }
  if (cachedSitePv) {
    val.textContent = cachedSitePv;
    wrap.hidden = false;
    return;
  }

  window.clearInterval(pvPollTimer);
  let elapsed = 0;
  pvPollTimer = window.setInterval(() => {
    elapsed += 400;
    const liveVal = document.getElementById('busuanzi_value_site_pv');
    const liveWrap = document.getElementById('visit-count');
    const text = liveVal?.textContent?.trim();
    if (text && liveWrap) {
      cachedSitePv = text;
      liveWrap.hidden = false;
      window.clearInterval(pvPollTimer);
    } else if (elapsed >= 10000) {
      window.clearInterval(pvPollTimer);
    }
  }, 400);
}

export function initBaseClient(): void {
  if (initialized) return;
  initialized = true;

  initHeroAndSwap();
  setRepoLinks();
  initThemeToggle();
  initBackToTop();
  syncVisitCount();

  document.addEventListener('astro:page-load', () => {
    setRepoLinks();
    syncVisitCount();
  });
}
